// Brand books / marketing plans over MCP (owner 1 Jan 2570): Claude sessions that make content (aoosocial,
// aoosite, brand work) read the brand's rules as Markdown and fetch its pictures as references. Served by the
// amgo-dev MCP server (already connected in every Claude session), read-only. Same text as the "ส่งออก" button.
import { untyped, type BotCaller } from '@/lib/services/bot/botApi'
import { brandDocToMarkdown } from '@/lib/marketing/brandDocMarkdown'
import { brandLabel } from '@/lib/constants/brands'
import type { DevTool } from '@/lib/mcp/devTools'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://app.amgovenger.com'
const KINDS = ['brand_book', 'marketing_plan']

export function brandDocTools(ErrorClass: new (m: string) => Error): DevTool[] {
  const fail = (m: string) => new ErrorClass(m)
  // the dev key acts as the owner (admin); anything else must not read every brand
  const guard = (caller: BotCaller) => {
    if (!caller.isAdmin) throw fail('brand docs need an admin key')
  }
  return [
    {
      name: 'brand_doc_list',
      description:
        'List brand books and marketing plans stored in amgo (brand slug, kind, title, status draft/approved, updated). ' +
        'Call before writing captions, ads, posts or pages for a brand, then read it with brand_doc_get.',
      inputSchema: { type: 'object', properties: { brand: { type: 'string', description: 'Brand slug, e.g. "jadore", "hape", "joolz" (optional)' } } },
      readOnly: true,
      async run(caller, args) {
        guard(caller)
        let q = untyped(caller.sb).from('brand_docs').select('brand, kind, title, status, updated_at').order('brand')
        if (typeof args.brand === 'string' && args.brand) q = q.eq('brand', args.brand.toLowerCase())
        const { data, error } = await q
        if (error) throw fail(error.message)
        return ((data ?? []) as { brand: string; kind: string; title: string; status: string; updated_at: string }[]).map((d) => ({
          brand: d.brand,
          brand_name: brandLabel(d.brand),
          kind: d.kind,
          title: d.title,
          status: d.status,
          updated: d.updated_at.slice(0, 10),
          url: `${APP_URL}/marketing/${d.brand}/doc/${d.kind}`,
        }))
      },
    },
    {
      name: 'brand_doc_get',
      description:
        "Read one brand's brand book (or marketing plan) as Markdown: personality, voice, wording to use/avoid, banned claims, " +
        'content pillars, visual style, facts we may claim, caption examples. Also returns its pictures (public URLs + captions) ' +
        'to download as style/product references for image or video generation. Follow the doc; a draft may still change.',
      inputSchema: {
        type: 'object',
        required: ['brand'],
        properties: {
          brand: { type: 'string', description: 'Brand slug from brand_doc_list' },
          kind: { type: 'string', enum: KINDS, description: 'Default brand_book' },
          images_only: { type: 'boolean', description: 'Return only the picture list (smaller)' },
        },
      },
      readOnly: true,
      async run(caller, args) {
        guard(caller)
        const brand = typeof args.brand === 'string' ? args.brand.toLowerCase() : ''
        const kind = typeof args.kind === 'string' && args.kind ? args.kind : 'brand_book'
        if (!brand) throw fail('brand is required')
        if (!KINDS.includes(kind)) throw fail(`kind must be one of ${KINDS.join(', ')}`)
        const { data, error } = await untyped(caller.sb)
          .from('brand_docs')
          .select('brand, kind, title, status, updated_at, html')
          .eq('brand', brand)
          .eq('kind', kind)
          .maybeSingle()
        if (error) throw fail(error.message)
        if (!data) throw fail(`no ${kind} for "${brand}" — see brand_doc_list`)
        const d = data as { title: string; status: string; updated_at: string; html: string }
        const { markdown, images } = brandDocToMarkdown(d.html)
        const head = { brand, brand_name: brandLabel(brand), kind, title: d.title, status: d.status, updated: d.updated_at.slice(0, 10), url: `${APP_URL}/marketing/${brand}/doc/${kind}` }
        return args.images_only ? { ...head, images } : { ...head, markdown, images }
      },
    },
  ]
}
