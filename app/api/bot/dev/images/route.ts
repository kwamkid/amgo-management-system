// POST /api/bot/dev/images — store one picture → { path, preview_url } (staged under the project).
//   JSON { project, data_base64, content_type } · or the raw file as the body with ?project=<slug> and
//   Content-Type image/png|jpeg|webp (curl --data-binary @shot.png — no base64 through a chat).
// Put `path` in steps[].image of a case, or in shots of a result (uat_result) — botDev.ts.
import { NextRequest } from 'next/server'
import { apiError, apiJson, authBotApi, readJson } from '@/lib/services/bot/botApi'
import { devProject, stageImage, uploadStepImage } from '@/lib/services/bot/botDev'

export async function POST(request: NextRequest) {
  const a = await authBotApi(request)
  if ('error' in a) return a.error
  const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
  if (type.startsWith('image/')) {
    const p = await devProject(a.caller, request.nextUrl.searchParams.get('project'))
    if ('error' in p) return p.error
    const r = await stageImage(a.caller, p.project, Buffer.from(await request.arrayBuffer()), type)
    if ('error' in r) return apiError(400, r.error)
    return apiJson({ path: r.path, preview_url: r.url }, 201)
  }
  const body = await readJson(request)
  if (!body) return apiError(400, 'body ต้องเป็น JSON object หรือไฟล์รูป')
  const p = await devProject(a.caller, typeof body.project === 'string' ? body.project : null)
  if ('error' in p) return p.error
  const r = await uploadStepImage(a.caller, p.project, body.data_base64, body.content_type)
  if ('error' in r) return apiError(400, r.error)
  return apiJson({ path: r.path, preview_url: r.url }, 201)
}
