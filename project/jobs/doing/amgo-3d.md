# Amgo 3D module (started 2 Jan 2027)

Spec: owner's zip `~/Downloads/Amgo_3D.zip` (START_HERE · 01_FEATURES · 02_HOUSE · 03_IMPORT · data/*.json · prototype/*.html · images/). Images contain family/house number/plates → never commit; upload to private bucket `d3-media` only.

## Owner decisions (2 Jan 2027)
- Create: admins + people in `d3_access` (position "ออกแบบภาพ 3D"). Everyone else sees only what is shared with them. No admin read-bypass (house = private).
- Round 1 must already have a rotatable 3D view with colour changes (pulled forward from step 3).
- Menu: own top-level entry "ออกแบบ 3D" → a set (sub-menu): choose folder / project, create new, upload/import.
- Work on main (owner runs parallel sessions; no branch switch). Migration shown to owner before it runs.

## Status
- [x] Migration `20270102100000_d3_module.sql` — owner ran it in the SQL Editor 2 Jan 2027
- [x] three + @react-three/fiber + drei + simple-icons installed
- [x] Menu set `design3d` ("ออกแบบ 3D") + my_profile flags has3dAccess / canCreate3d
- [x] /3d home + /3d/folder/[id] (drag onto folder, move warning), /3d/shared, /3d/new, /3d/import (guide + wrong-extension check), /3d/[id] tabs 3D · ภาพรวม · ห้อง · รูป · งาน, ShareModal
- [x] 3D viewer (components/d3/ModelCanvas.tsx) from plan JSON: whole / per floor / top / cut walls / walk / knock out (locked walls explain) / paint whole or per element · autosave to d3_variants
- [x] Imported บ้านของผม with scripts/d3-import-house.mjs (project b0a09246-5159-4229-98b5-09a701dee747) + empty ออกบูธ ครั้งที่ 1. Source = ~/Downloads/Amgo_3D.zip (extract, pass folder)
- [ ] Owner to try on phone + desktop; /ui-check at 375 px not run yet
- [ ] Permission tests from spec ("ทดสอบสิทธิ์ให้ผ่านก่อนเปิดใช้") need a second staff account
- [ ] Regenerate types/database.ts for d3_* (service uses an untyped client until then)
- [ ] Next steps (spec order): 2 furniture library + GLB/STL upload (d3_assets, d3_placements) · 3 plan editor + DXF import · 4 public link + embed (d3_share_links, /3d/share, /3d/embed) · 5 booth
- Known gaps: furniture drag in 3D waits for the library; walk mode = buttons + drag to look (no collision); wall taps need zoom on small screens
