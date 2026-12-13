---
paths:
  - public/deck/**
  - public/**/deck.js
  - public/**/deck.css
  - public/hape/hotel/**
  - public/hape/influencer/**
---
# Hand-made slide decks (owner 13 Dec 2026)

- ONE engine for every deck: `public/deck/deck.js` + `deck.css` = copy of `aoo-techstack/slides/templates/` (change it there first; docs SLIDES.md, skill /slide-presentation). Controls copy the Nerd MarTech course slides.
  Controls stay hidden: edge click / swipe / keys, thumbnail strip on the bottom edge (T pins), overview grid (G),
  F full screen, L next language, language dropdown top-right, shared pop-over `deck.pop(html, cls)`.
- A deck = its own `deck.css` (look; sets `--deck-accent`, `--deck-font`) + `deck.js` (content) calling
  `Deck.start({ stage, langs, dict, transition, onShow })`. Never re-add per-deck nav buttons, menus or progress bars.
- Languages: static HTML `data-t="key"` with Thai inline + dict `{ key: { en, zh, ja } }` (e.g. `family-room/i18n.js`);
  generated HTML uses `Deck.tx({ th, en, zh, ja })`. Check every language for overflow (English runs longest).
- Product photos (every angle) come from aoo: `node scripts/aoo-images.mjs --codes A,B --out <dir>` → `<code>-<n>.webp`
  + `index.json`. Codes with no aoo photos are listed; show those as plain chips.
- Logos on red backgrounds: `public/pricelist/brand/hape-white.png`, `agd-white.png` (no white chip behind logos).
- Live decks: /hape/hotel/family-room.html (TH/EN/ZH/JA) · /hape/influencer/jadore.html (TH/EN).
