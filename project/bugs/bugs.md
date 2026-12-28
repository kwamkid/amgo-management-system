# Bugs — found, not fixed yet

> One entry: `## YYYY-MM-DD · area · symptom` + what is known. Fixed → move it to `bugs_fixed.md` with root cause + fix.

<!-- toc -->
**Contents** (1)
- 2026-12-28 · components/aoo/date-range-picker.tsx · eslint error setState in effect
<!-- /toc -->

---



## 2026-12-28 · components/aoo/date-range-picker.tsx · eslint error setState in effect
- eslint `react-hooks/set-state-in-effect` at ~line 217 (pre-existing, seen while fixing the picker circle 0b605df). Not fixed; behaviour OK.
