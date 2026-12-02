// Private static pages under public/internal/** (owner 2026-12-02).
// Files there hold cost / margin numbers, so the proxy lets only these
// amgo users open them: not logged in → /login, anyone else → /unauthorized.
// New person = one more id here. New folder rule = one more entry.

export const INTERNAL_PAGES: { prefix: string; userIds: string[] }[] = [
  {
    // AGD brand plans with our cost (Central forecast …)
    prefix: '/internal/',
    userIds: [
      '31e03073-e7c4-44bd-a473-e2fedc1b20e5', // แอม (owner)
      'bbd674a4-405d-455b-ad66-befadd9ddf79', // กอล์ฟ
    ],
  },
]

export function internalPageRule(path: string) {
  return INTERNAL_PAGES.find((r) => path.startsWith(r.prefix)) ?? null
}
