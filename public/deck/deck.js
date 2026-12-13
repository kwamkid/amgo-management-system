// Central engine for hand-made slide decks in public/ (Hape Family Room, J'adore …). Owner 13 Dec 2026: one template for
// every deck, controls hidden like the Nerd MarTech course slides — edge click / swipe / keys, thumbnail strip at the
// bottom edge, overview grid, language dropdown top-right, a shared pop-over. Each deck keeps its own look (deck CSS)
// and content (deck JS) and calls Deck.start({...}).
//
// Keys: → / Space / Enter / PageDown next · ← / PageUp / Backspace back · Home / End · G all slides · T pin thumbnails
//       F full screen · L next language · Esc close
// Text in several languages: static HTML  → <h2 data-t="key">Thai</h2> + dict { key: { en, zh, ja } }
//                            generated HTML → Deck.tx({ th, en, zh, ja }) (spans, CSS shows the current one)
window.Deck = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const NAMES = { th: 'ไทย', en: 'English', zh: '中文', ja: '日本語' }
  const UI = {
    th: { all: 'สไลด์ทั้งหมด', help: '← → เปลี่ยนหน้า · G ดูทุกหน้า · T แถบภาพย่อ · F เต็มจอ', close: 'ปิด', page: 'หน้า' },
    en: { all: 'All slides', help: '← → change slide · G all slides · T thumbnails · F full screen', close: 'Close', page: 'Slide' },
    zh: { all: '全部页面', help: '← → 翻页 · G 全部页面 · T 缩略图 · F 全屏', close: '关闭', page: '第' },
    ja: { all: 'すべてのスライド', help: '← → ページ移動 · G 一覧 · T サムネイル · F 全画面', close: '閉じる', page: 'スライド' },
  }
  const tx = o => Object.entries(o).map(([l, v]) => `<span lang="${l}">${v}</span>`).join('')
  const el = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html })

  function start(opt = {}) {
    const W = opt.width || 1600
    const H = opt.height || 900
    const stage = opt.stage || document.querySelector('.stage')
    const slides = [...stage.querySelectorAll(opt.slides || '.slide')]
    const langs = opt.langs || ['th']
    const dict = opt.dict || {}
    const root = document.documentElement
    const body = document.body
    let cur = -1
    let busy = false
    let lang = langs[0]
    let minisDirty = true

    // ---------- stage + slides ----------
    const fit = () => (stage.style.transform = `scale(${Math.min(innerWidth / W, innerHeight / H)})`)
    const bar = el('div', 'deck-bar', '<i></i>')
    body.append(bar)
    function countUp(n) {
      const end = +n.dataset.count
      let k = 0
      const id = setInterval(() => {
        k++
        n.textContent = Math.round(end * (1 - Math.pow(1 - k / 30, 3)))
        if (k >= 30) clearInterval(id)
      }, 40)
    }
    function show(n) {
      slides.forEach((s, k) => s.classList.toggle('is-on', k === n))
      cur = n
      bar.firstChild.style.width = `${((n + 1) / slides.length) * 100}%`
      history.replaceState(null, '', `${location.search}#${n + 1}`)
      slides[n].querySelectorAll('[data-count]').forEach(countUp)
      thumbs?.forEach((b, k) => b.classList.toggle('is-cur', k === n))
      opt.onShow?.(n, slides[n])
    }
    async function go(n) {
      n = Math.max(0, Math.min(slides.length - 1, n))
      if (n === cur || busy) return
      if (calm || !opt.transition || cur < 0) return show(n)
      busy = true
      try { await opt.transition(cur, n, () => show(n)) } finally { busy = false }
    }

    // ---------- languages ----------
    const css = el('style', '')
    css.textContent = langs.map(l => `html[data-lang="${l}"] body [lang]:not([lang="${l}"]){display:none!important}`).join('')
    document.head.append(css)
    let langBox = null
    function setLang(l) {
      if (!langs.includes(l)) l = langs[0]
      lang = l
      root.dataset.lang = l
      root.lang = l === 'zh' ? 'zh-Hans' : l
      try { localStorage.setItem(`deck-lang:${location.pathname}`, l) } catch {}
      document.querySelectorAll('[data-t]').forEach(n => {
        if (n.closest('.deck-mini')) return
        if (n._th === undefined) n._th = n.innerHTML
        n.innerHTML = (l !== 'th' && dict[n.dataset.t]?.[l]) || n._th
      })
      const u = UI[l] || UI.en
      help.textContent = u.help
      tab.textContent = u.all
      if (langBox) {
        langBox.querySelector('.deck-lang-cur').textContent = NAMES[l] || l
        langBox.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('is-sel', b.dataset.lang === l))
      }
      minisDirty = true
      if (body.classList.contains('deck-all')) buildGrid()
      opt.onLang?.(l)
    }
    if (langs.length > 1) {
      langBox = el('div', 'deck-lang', `<button class="deck-lang-btn" aria-haspopup="true" aria-expanded="false"><span class="deck-lang-cur"></span><i></i></button>
        <div class="deck-lang-menu" hidden>${langs.map(l => `<button data-lang="${l}">${NAMES[l] || l}</button>`).join('')}</div>`)
      body.append(langBox)
      const btn = langBox.querySelector('.deck-lang-btn')
      const menu = langBox.querySelector('.deck-lang-menu')
      const open = v => { menu.hidden = !v; btn.setAttribute('aria-expanded', v) }
      btn.onclick = e => { e.stopPropagation(); open(menu.hidden) }
      menu.onclick = e => { const b = e.target.closest('[data-lang]'); if (b) { setLang(b.dataset.lang); open(false) } }
      addEventListener('click', e => { if (!e.target.closest('.deck-lang')) open(false) })
    }

    // ---------- hidden controls: help, edge zones, swipe ----------
    const help = el('div', 'deck-help')
    body.append(help)
    ;['l', 'r'].forEach(d => body.append(el('div', `deck-edge ${d}`, `<svg viewBox="0 0 24 24"><path d="${d === 'l' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`)))
    const LIVE = 'a, button, input, textarea, select, video, [data-ba], .deck-strip, .deck-tab, .deck-lang, .deck-pop, .deck-grid'
    const edge = e => {
      if (body.classList.contains('deck-all') || document.querySelector('.deck-pop')) return 0
      if (e.target.closest?.(LIVE)) return 0
      const w = innerWidth * 0.09
      return e.clientX < w ? -1 : e.clientX > innerWidth - w ? 1 : 0
    }
    let lastTouch = 0
    addEventListener('touchstart', () => (lastTouch = Date.now()), { passive: true })
    addEventListener('mousemove', e => {
      if (Date.now() - lastTouch < 1000) return
      const d = edge(e)
      body.classList.toggle('deck-nav-l', d === -1)
      body.classList.toggle('deck-nav-r', d === 1)
      const peek = body.classList.contains('deck-peek')
      body.classList.toggle('deck-peek', !body.classList.contains('deck-all') && e.clientY > innerHeight - (peek ? strip.offsetHeight + 24 : 90))
      body.classList.add('deck-awake')
      clearTimeout(body._idle)
      body._idle = setTimeout(() => body.classList.remove('deck-awake'), 2500)
    })
    addEventListener('click', e => {
      const d = edge(e)
      if (d && !String(getSelection())) go(cur + d)
    })
    let x0 = null
    addEventListener('touchstart', e => { x0 = e.target.closest(LIVE) ? null : e.touches[0].clientX }, { passive: true })
    addEventListener('touchend', e => {
      if (x0 === null) return
      const dx = e.changedTouches[0].clientX - x0
      if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1))
      x0 = null
    })

    // ---------- thumbnails: strip at the bottom edge + overview grid (G) ----------
    function mini(s) {
      const box = el('div', 'deck-mini')
      const c = s.cloneNode(true)
      c.classList.add('is-on')
      c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'))
      c.querySelectorAll('video').forEach(v => { const im = document.createElement('img'); im.src = v.getAttribute('poster') || ''; v.replaceWith(im) })
      c.querySelectorAll('img').forEach(im => (im.loading = 'lazy'))
      c.querySelectorAll('[data-count]').forEach(n => (n.textContent = n.dataset.count))
      box.append(c)
      return box
    }
    const strip = el('div', 'deck-strip', '<div class="deck-row"></div>')
    const tab = el('button', 'deck-tab')
    body.append(strip, tab)
    let thumbs = null
    function buildStrip() {
      if (!minisDirty && thumbs) return
      const row = strip.firstChild
      row.innerHTML = ''
      thumbs = slides.map((s, k) => {
        const b = el('button', `deck-th${k === cur ? ' is-cur' : ''}`, `<span class="deck-n">${k + 1}</span>`)
        b.prepend(mini(s))
        b.onclick = e => { e.stopPropagation(); go(k) }
        row.append(b)
        return b
      })
      minisDirty = false
    }
    new MutationObserver(() => {
      if (!body.classList.contains('deck-peek') && !body.classList.contains('deck-pin')) return
      buildStrip()
      const b = thumbs[cur]
      if (b) strip.firstChild.scrollTo({ left: b.offsetLeft - strip.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth' })
    }).observe(body, { attributes: true, attributeFilter: ['class'] })
    const pin = v => body.classList.toggle('deck-pin', v ?? !body.classList.contains('deck-pin'))
    tab.onclick = e => { e.stopPropagation(); pin() }

    const grid = el('div', 'deck-grid')
    body.append(grid)
    function buildGrid() {
      grid.innerHTML = ''
      slides.forEach((s, k) => {
        const b = el('button', `deck-cell${k === cur ? ' is-cur' : ''}`, `<span class="deck-n">${k + 1}</span>`)
        b.prepend(mini(s))
        b.onclick = () => { all(false); go(k) }
        grid.append(b)
      })
      sizeGrid()
    }
    function sizeGrid() {
      const pad = 32, gap = 24, min = 320
      const w = grid.clientWidth || innerWidth
      const cols = Math.max(1, Math.floor((w - pad * 2 + gap) / (min + gap)))
      const cw = (w - pad * 2 - gap * (cols - 1)) / cols
      grid.style.setProperty('--deck-cols', cols)
      grid.style.setProperty('--deck-ms', cw / W)
    }
    function all(v) {
      const on = v ?? !body.classList.contains('deck-all')
      body.classList.toggle('deck-all', on)
      body.classList.remove('deck-peek', 'deck-pin')
      if (on) { buildGrid(); grid.querySelector('.is-cur')?.scrollIntoView({ block: 'center' }) }
    }

    // ---------- pop-over (product photos, zoom …) ----------
    function pop(html, cls = '') {
      closePop()
      const p = el('div', `deck-pop ${cls}`, `<div class="deck-pop-box" role="dialog" aria-modal="true">
        <button class="deck-pop-x" aria-label="${(UI[lang] || UI.en).close}">×</button>${html}</div>`)
      p.addEventListener('click', e => { if (e.target === p || e.target.closest('.deck-pop-x')) closePop() })
      body.append(p)
      return p
    }
    function closePop() { document.querySelectorAll('.deck-pop').forEach(p => p.remove()) }

    // ---------- keys ----------
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key
      if (document.querySelector('.deck-pop')) { if (k === 'Escape') closePop(); opt.onPopKey?.(e); return }
      if (body.classList.contains('deck-all') && !['g', 'G', 'Escape'].includes(k)) return
      if ([' ', 'Enter'].includes(k) && e.target.closest?.('button, a')) return
      if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); go(cur + 1) }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); go(cur - 1) }
      else if (k === 'Home') go(0)
      else if (k === 'End') go(slides.length - 1)
      else if (k === 'f' || k === 'F') document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.().catch(() => {})
      else if (k === 'g' || k === 'G') all()
      else if (k === 't' || k === 'T') pin()
      else if ((k === 'l' || k === 'L') && langs.length > 1) setLang(langs[(langs.indexOf(lang) + 1) % langs.length])
      else if (k === 'Escape') { all(false); pin(false) }
    })
    addEventListener('resize', () => { fit(); if (body.classList.contains('deck-all')) sizeGrid() })

    // ---------- go ----------
    const q = new URLSearchParams(location.search)
    let saved = null
    try { saved = localStorage.getItem(`deck-lang:${location.pathname}`) } catch {}
    setLang(q.get('lang') || saved || langs[0])
    fit()
    show(Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.slice(1), 10) || 1) - 1)))
    return { go, show, slides, pop, closePop, setLang, get cur() { return cur }, get lang() { return lang }, calm }
  }

  return { start, tx, calm }
})()
