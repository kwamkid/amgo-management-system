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
- Step 2 furniture library (2 Jan 2027, code done, committed):
  - [x] Owner ran `20270102200000_d3_library.sql` (2 Jan 2027) (d3_assets · d3_asset_costs · d3_asset_favorites · d3_placements · bucket d3-assets)
  - [x] Seeded 12 office items with scripts/d3-seed-furniture.mjs
  - [x] /3d/library (search, category chips, favourites, detail with preview + downloads) · AssetModal (box from size, GLB/STL read in the browser → GLB, unit + up-axis choice, "ขนาดถูกต้อง" confirm, DWG/SKP/MAX kept as source, DXF as 2D drawing, cost only for creators) · import page saves into the library
  - [x] 3D tab tool "เฟอร์นิเจอร์": add from library (or new item kept in this project), drag on floor (5 cm snap), rotate 90°/15°, colour, เอาออก/ใส่คืน, delete; total price of pieces shown under the canvas
  - [x] Tested in Chrome: STL upload → 60 × 40 × 75 ซม., save → GLB reloads in detail view; placed MITTZON in บ้านของผม ground floor, rotate, colour, drag, reload keeps it, เอาออก, delete; library delete (+ files). Test data removed. Not tested: phone 375 px, a non-creator account
  - Gaps: no thumbnails yet (card = category icon on the item colour; thumb_path unused) · placement changes are not in the undo history · owner will send his own furniture files later
- [ ] Next steps (spec order): 3 plan editor + DXF import · 4 public link + embed (d3_share_links, /3d/share, /3d/embed) · 5 booth
- Known gaps: walk mode = buttons + drag to look (no collision); wall taps need zoom on small screens
