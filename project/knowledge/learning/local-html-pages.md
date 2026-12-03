# Local HTML pages (reports opened from disk)

> Traps when building standalone .html reports that the owner opens with `open file.html` (not via a server).

<!-- toc -->
**Contents** (2)
- 2026-11-23 — charset, embeds, testing
- 2026-12-04 — shared state for internal static pages
<!-- /toc -->

---

## 2026-11-23 — charset, embeds, testing
- Always start the file with `<!doctype html><meta charset="utf-8">` — Artifact publish adds it for you, a local file does not; served over HTTP without it, Thai renders as mojibake.
- TikTok post embeds work in a plain iframe: `https://www.tiktok.com/embed/v2/<videoId>` (loading="lazy"). YouTube embeds may refuse to play from file:// (no referrer) — keep a link fallback.
- Claude-in-Chrome cannot open file:// URLs → test with `python3 -m http.server <port> --bind 127.0.0.1` in the page's folder, then kill it.

## 2026-12-04 — shared state for internal static pages
- Pages under `public/internal/**` that keep user choices: save through `/api/internal/state` (GET/PUT `{key,state}`, service role, same user list as `lib/auth/internalPages.ts`) into `internal_page_state` (RLS on, no policies); keep localStorage only as an offline copy. Example: J'adore forecast page.
- Load = lay saved values over the defaults (`merge()`), never "reset when the shape changed" — a version bump silently wiped the owner's choices once. One-time data fixes go in `merge()` behind a `rev` number.
- `arr.map(fn)` passes the index as the 2nd argument: a function with an optional 2nd parameter (`model(a, months)`) broke the whole page. Wrap it: `arr.map(function(a){return fn(a)})`.
