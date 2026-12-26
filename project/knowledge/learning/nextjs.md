# Next.js / React traps
> Next.js app-router and React traps seen in this repo.

<!-- toc -->
**Contents** (1)
- 2026-12-27 — Shared layout for a page group
<!-- /toc -->

---

## 2026-12-27 — Shared layout for a page group
- A server `layout.tsx` that imports the `components/shared` barrel fails the build ("useEffect only in Client Component") because the barrel pulls client hooks. Mark the layout `'use client'` (the /retail shell) or import the single file.
- Two `DataGrid`s rendered in the same JSX position (toggle between tables) share column state; give each a distinct `key` or the second table shows the first one's columns.
- Hooks before early returns: put `if (focus) return …` after every `useMemo`, or React throws on the toggle.
