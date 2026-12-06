# Chrome testing (Claude in Chrome)

> Traps when Claude presses the app in the owner's Chrome.

<!-- toc -->
**Contents** (2)
- 2026-11-24 — dnd-kit boards need a stepped synthetic drag
- 2026-12-06 — never resize the owner's Chrome window for phone tests
<!-- /toc -->

---

## 2026-11-24 — dnd-kit boards need a stepped synthetic drag
- `computer left_click_drag` does not trigger dnd-kit (MouseSensor needs moves past `distance: 4`). What works: `javascript_tool` dispatching `mousedown` on the card, ~15 `mousemove` on `document` 30 ms apart, then `mouseup` (used on /dev/bugs and /dev/releases). A real hand-drag still needs a human check.
- Screenshots right after a state change can show the previous frame (board looked unchanged after a status save, DOM was already right). Check the DOM or take a second screenshot before calling it a bug.

## 2026-12-06 — never resize the owner's Chrome window for phone tests
- `resize_window` (390px) left the owner's real Chrome stuck in a debugging viewport: page shifted right and cut off ("Claude started debugging this browser" bar). Test widths in an `<iframe style="width:390px">` built with `javascript_tool` and measure `getBoundingClientRect().right > clientWidth`; if a resize was done, resize back (1728×1000 on the owner's MBP) and tell him to press Cancel on the bar + reload.
- Static pages under `public/` are cached by the local server and Chrome: after a rebuild use Cmd+Shift+R, and give shared css/js a `?v=<hash>` so customers never keep an old copy.
