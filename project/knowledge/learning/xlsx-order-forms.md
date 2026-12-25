# Filling supplier xlsx order forms
> Techniques and traps for writing qty into a brand's own Excel form (Hape, J'adore) without losing pictures.

<!-- toc -->
**Contents** (1)
- 2026-12-25 — patch the sheet XML, never re-save with SheetJS/openpyxl
<!-- /toc -->

---

## 2026-12-25 — patch the sheet XML, never re-save with SheetJS/openpyxl
- Unzip → set `<c r="G12"><v>qty</v></c>` in `xl/worksheets/sheetN.xml` → update cached `<v>` of dependent formula cells → `fullCalcOnLoad="1"` on `<calcPr>` → re-zip with `zip -X -D` (no directory entries, `[Content_Types].xml` first). Pictures and formulas survive.
- Formula cells can be shared formulas `<f t="shared" si="5"/>` — match `<f[^>]*/>` as well as `<f>…</f>`.
- Hape's J'adore 2027 form styles Order Qty (col G) as `$#,##0.00` → clone that `cellXfs` entry with `numFmtId="3"` and point the G cells at it, or the qty reads as dollars.
- Gmail 25 MB: Hape consolidated list is 21 MB. Drop sheets that hold no ordered lines (remove `<sheet>`, its rel, every part only it references, Content_Types overrides, definedNames, calcChain) and `sips -Z 360` images > 60 KB → 21→7 MB, J'adore 9→4 MB. Script: scratch `slim.py` (copy kept in this note's spirit; rewrite if needed). Verify with SheetJS read + `qlmanage -t`.
- Give the owner files as `http://localhost:4780/cowork/<path>` links — relative markdown file links don't open from chat.
