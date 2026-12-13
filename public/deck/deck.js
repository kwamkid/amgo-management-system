// aoo slide-deck engine. Central copy: aoo-techstack/slides/ — copy deck.js + deck.css into a project's public/deck/.
// Controls follow the Nerd MarTech course slides (aoosite …/course/…/assets/slides.js, owner 13 Dec 2026: "that one is
// the best"): edge click / swipe / keys, thumbnail strip on the bottom edge with hub + PDF buttons, overview grid (G),
// click-to-reveal steps, plus a language dropdown top-right and a shared pop-over. A deck keeps its own look (deck CSS)
// and content (deck JS) and calls Deck.start({...}).
//
// Keys: → / Space / Enter / PageDown next · ← / PageUp / Backspace back · Home / End · G all slides · T pin thumbnails
//       F full screen · L next language · Esc close
// Text in several languages: static HTML  → <h2 data-t="key">Thai</h2> + dict { key: { en, zh, ja } }
//                            generated HTML → Deck.tx({ th, en, zh, ja }) (spans, CSS shows the current one)
// Click-to-reveal: elements with data-step="1..N" appear one by one before the slide changes.
window.Deck = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const NAMES = { th: 'ไทย', en: 'English', zh: '中文', ja: '日本語' }
  // Flags as inline SVG (Windows has no emoji flags)
  const svg = (vb, body) => `<svg class="deck-flag" viewBox="${vb}" aria-hidden="true">${body}</svg>`
  const STAR = 'M0,-1L.588,.809L-.951,-.309L.951,-.309L-.588,.809Z'
  const FLAGS = {
    th: svg('0 0 9 6', '<path fill="#a51931" d="M0 0h9v6H0z"/><path fill="#f4f5f8" d="M0 1h9v4H0z"/><path fill="#2d2a4a" d="M0 2h9v2H0z"/>'),
    en: svg('0 0 60 30', '<path fill="#012169" d="M0 0h60v30H0z"/><path stroke="#fff" stroke-width="6" d="M0 0l60 30M60 0L0 30"/><path stroke="#c8102e" stroke-width="2" d="M0 0l60 30M60 0L0 30"/><path stroke="#fff" stroke-width="10" d="M30 0v30M0 15h60"/><path stroke="#c8102e" stroke-width="6" d="M30 0v30M0 15h60"/>'),
    zh: svg('0 0 30 20', `<path fill="#ee1c25" d="M0 0h30v20H0z"/><g fill="#ffff00"><path transform="translate(5 5) scale(3)" d="${STAR}"/>${[[10,2],[12,4],[12,7],[10,9]].map(([x,y]) => `<path transform="translate(${x} ${y}) scale(1)" d="${STAR}"/>`).join('')}</g>`),
    ja: svg('0 0 3 2', '<path fill="#fff" d="M0 0h3v2H0z"/><circle fill="#bc002d" cx="1.5" cy="1" r=".6"/>'),
  }
  const FLAG = l => FLAGS[l] || ''
  const UI = {
    th: { all: 'สไลด์ทั้งหมด', help: '← → เปลี่ยนหน้า · G ดูทุกหน้า · T แถบภาพย่อ · F เต็มจอ', close: 'ปิด', pdf: 'บันทึกเป็น PDF', rotate: 'หมุนโทรศัพท์เป็นแนวนอนเพื่อดูเต็มจอ',
      pdfTip: 'ในหน้าต่างพิมพ์ ช่อง <b>Destination</b> เลือก <b>Save as PDF</b> · ถ้าเลือกเครื่องพิมพ์จะได้ A4 มีขอบขาว', safari: 'Safari ทำ PDF 16:9 ไม่ได้ เปิดหน้านี้ใน Google Chrome แล้วกดปุ่มนี้อีกครั้ง' },
    en: { all: 'All slides', help: '← → change slide · G all slides · T thumbnails · F full screen', close: 'Close', pdf: 'Save as PDF', rotate: 'Turn your phone sideways for full screen',
      pdfTip: 'In the print window choose <b>Destination: Save as PDF</b>', safari: 'Safari cannot make a 16:9 PDF. Open this page in Google Chrome and press again.' },
    zh: { all: '全部页面', help: '← → 翻页 · G 全部页面 · T 缩略图 · F 全屏', close: '关闭', pdf: '保存为 PDF', rotate: '横屏观看效果更佳',
      pdfTip: '在打印窗口的「目标打印机」选择 <b>另存为 PDF</b>', safari: 'Safari 无法生成 16:9 PDF，请用 Google Chrome 打开本页再试。' },
    ja: { all: 'すべてのスライド', help: '← → ページ移動 · G 一覧 · T サムネイル · F 全画面', close: '閉じる', pdf: 'PDF で保存', rotate: '横向きにすると大きく表示されます',
      pdfTip: '印刷画面の「送信先」で <b>PDF に保存</b> を選んでください', safari: 'Safari では 16:9 の PDF を作れません。Google Chrome で開いてもう一度押してください。' },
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
    const has = c => body.classList.contains(c)
    const u = () => UI[lang] || UI.en
    let cur = -1
    let busy = false
    let lang = langs[0]
    let minisDirty = true
    root.style.setProperty('--deck-w', `${W}px`)
    root.style.setProperty('--deck-h', `${H}px`)

    // ---------- stage: pinned to the screen centre and scaled around its own centre (deck.css .deck-stage) ----------
    // a 1600px grid item on a phone used to start at the left edge and the scaled slide landed off screen (13 Dec)
    stage.classList.add('deck-stage')
    const fit = () => (stage.style.transform = `translate(-50%, -50%) scale(${Math.min(innerWidth / W, innerHeight / H)})`)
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

    // ---------- click-to-reveal steps ----------
    const stepsOf = s => [...s.querySelectorAll('[data-step]')]
    const maxStep = s => Math.max(0, ...stepsOf(s).map(e => +e.dataset.step || 0))
    function setStep(s, k) {
      s._st = k
      stepsOf(s).forEach(e => {
        const on = (+e.dataset.step || 0) <= k
        const was = !e.classList.contains('deck-st-hide')
        e.classList.toggle('deck-st-hide', !on)
        if (on && !was) { e.classList.remove('deck-st-in'); void e.offsetWidth; e.classList.add('deck-st-in') }
      })
    }

    function show(n, atEnd) {
      slides.forEach((s, k) => s.classList.toggle('is-on', k === n))
      const moved = n !== cur
      cur = n
      setStep(slides[n], atEnd ? maxStep(slides[n]) : 0)
      bar.firstChild.style.width = `${((n + 1) / slides.length) * 100}%`
      history.replaceState(null, '', `${location.search}#${n + 1}`)
      slides[n].querySelectorAll('[data-count]').forEach(countUp)
      if (thumbs) { thumbs.forEach((b, k) => b.classList.toggle('is-cur', k === n)); if (moved) centreThumb() }
      opt.onShow?.(n, slides[n])
    }
    async function go(n, atEnd) {
      n = Math.max(0, Math.min(slides.length - 1, n))
      if (n === cur || busy) return
      if (calm || !opt.transition || cur < 0) return show(n, atEnd)
      busy = true
      try { await opt.transition(cur, n, () => show(n, atEnd)) } finally { busy = false }
    }
    function next() { const s = slides[cur]; (s._st || 0) < maxStep(s) ? setStep(s, (s._st || 0) + 1) : go(cur + 1) }
    function prev() { const s = slides[cur]; (s._st || 0) > 0 ? setStep(s, s._st - 1) : go(cur - 1, true) }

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
      help.textContent = u().help
      rotate.textContent = u().rotate
      tab.textContent = u().all
      pdfBtn.lastChild.textContent = u().pdf
      if (langBox) {
        langBox.querySelector('.deck-lang-cur').innerHTML = FLAG(l) || NAMES[l] || l
        langBox.querySelector('.deck-lang-btn').setAttribute('aria-label', NAMES[l] || l)
        langBox.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('is-sel', b.dataset.lang === l))
      }
      minisDirty = true
      if (has('deck-all')) buildGrid()
      opt.onLang?.(l)
    }
    if (langs.length > 1) {
      langBox = el('div', 'deck-lang', `<button class="deck-lang-btn" aria-haspopup="true" aria-expanded="false"><span class="deck-lang-cur"></span><i></i></button>
        <div class="deck-lang-menu" hidden>${langs.map(l => `<button data-lang="${l}">${FLAG(l)}<span>${NAMES[l] || l}</span></button>`).join('')}</div>`)
      body.append(langBox)
      const btn = langBox.querySelector('.deck-lang-btn')
      const menu = langBox.querySelector('.deck-lang-menu')
      const open = v => { menu.hidden = !v; btn.setAttribute('aria-expanded', v) }
      btn.onclick = e => { e.stopPropagation(); open(menu.hidden) }
      menu.onclick = e => { const b = e.target.closest('[data-lang]'); if (b) { setLang(b.dataset.lang); open(false) } }
      addEventListener('click', e => { if (!e.target.closest('.deck-lang')) open(false) })
    }

    // ---------- hidden controls: help, edge zones (the only click targets that change slides), swipe ----------
    const help = el('div', 'deck-help')
    const rotate = el('div', 'deck-rotate')
    body.append(help, rotate)
    ;['l', 'r'].forEach(d => body.append(el('div', `deck-edge ${d}`, `<svg viewBox="0 0 24 24"><path d="${d === 'l' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`)))
    const LIVE = 'a, button, input, textarea, select, video, [data-ba], .deck-strip, .deck-tab, .deck-lang, .deck-pop, .deck-grid'
    const edge = e => {
      if (has('deck-all') || document.querySelector('.deck-pop')) return 0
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
      const peek = has('deck-peek')
      const want = !has('deck-all') && !document.querySelector('.deck-pop') && e.clientY > innerHeight - (peek ? strip.offsetHeight + 20 : 130)
      if (want !== peek) { body.classList.toggle('deck-peek', want); if (want) openStrip() }
    })
    addEventListener('click', e => {
      const d = edge(e)
      if (!d || String(getSelection())) return
      d > 0 ? next() : prev()
    })
    let x0 = null
    addEventListener('touchstart', e => { x0 = e.target.closest(LIVE) ? null : e.touches[0].clientX }, { passive: true })
    addEventListener('touchend', e => {
      if (x0 === null) return
      const dx = e.changedTouches[0].clientX - x0
      if (Math.abs(dx) > 40 && !String(getSelection())) dx < 0 ? next() : prev()
      x0 = null
    })

    // ---------- thumbnails: strip at the bottom edge + overview grid (G) ----------
    function mini(s, k) {
      const box = el('div', 'deck-mini')
      const c = s.cloneNode(true)
      c.classList.add('is-on')
      c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'))
      c.querySelectorAll('.deck-st-hide').forEach(x => x.classList.remove('deck-st-hide'))
      c.querySelectorAll('video').forEach(v => { const im = document.createElement('img'); im.src = v.getAttribute('poster') || ''; v.replaceWith(im) })
      c.querySelectorAll('img').forEach(im => (im.loading = 'lazy'))
      c.querySelectorAll('[data-count]').forEach(n => (n.textContent = n.dataset.count))
      c.append(el('span', 'deck-tn', k + 1))
      box.append(c)
      return box
    }
    const strip = el('div', 'deck-strip', '<div class="deck-strip-bar"></div><div class="deck-row"></div>')
    const row = strip.lastChild
    const tab = el('button', 'deck-tab')
    const pdfBtn = el('button', 'deck-pdf', '<svg viewBox="0 0 24 24"><path d="M12 3v11m0 0l-4-4m4 4l4-4M5 17v3h14v-3"/></svg><span></span>')
    if (opt.hub) strip.firstChild.append(Object.assign(el('a', 'deck-hub', opt.hub.label), { href: opt.hub.href }))
    else strip.firstChild.append(el('span', ''))
    strip.firstChild.append(pdfBtn)
    body.append(strip, tab)
    let thumbs = null
    function buildStrip() {
      if (!minisDirty && thumbs) return
      row.innerHTML = ''
      thumbs = slides.map((s, k) => {
        const b = el('button', `deck-th${k === cur ? ' is-cur' : ''}`, `<span class="deck-n">${k + 1}</span>`)
        b.title = `${k + 1}`
        b.prepend(mini(s, k))
        b.onclick = e => { e.stopPropagation(); go(k) }
        row.append(b)
        return b
      })
      minisDirty = false
    }
    // scroll the strip to the current slide only when it opens or the slide changes — never while the user scrolls it
    function centreThumb() {
      const b = thumbs?.[cur]
      if (b && (has('deck-peek') || has('deck-pin'))) row.scrollTo({ left: b.offsetLeft - row.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth' })
    }
    function openStrip() { buildStrip(); requestAnimationFrame(centreThumb) }
    const pin = v => { const on = v ?? !has('deck-pin'); body.classList.toggle('deck-pin', on); if (on) openStrip(); else body.classList.remove('deck-peek') }
    tab.onclick = e => { e.stopPropagation(); pin() }

    const grid = el('div', 'deck-grid')
    body.append(grid)
    function buildGrid() {
      grid.innerHTML = ''
      slides.forEach((s, k) => {
        const b = el('button', `deck-cell${k === cur ? ' is-cur' : ''}`)
        b.append(mini(s, k))
        b.onclick = () => { all(false); go(k) }
        grid.append(b)
      })
      sizeGrid()
    }
    // overview (Nerd MarTech): columns fill the full width, every cell is a fixed-pixel 16:9 slide
    function sizeGrid() {
      const pad = 32, gap = 24, min = 340
      const w = root.clientWidth
      const cols = Math.max(1, Math.floor((w - pad * 2 + gap) / (min + gap)))
      const cw = Math.floor((w - pad * 2 - gap * (cols - 1)) / cols)
      grid.style.setProperty('--deck-cols', cols)
      grid.style.setProperty('--deck-cw', `${cw}px`)
      grid.style.setProperty('--deck-ch', `${Math.round((cw * H) / W)}px`)
      grid.style.setProperty('--deck-ms', cw / W)
    }
    function all(v) {
      const on = v ?? !has('deck-all')
      body.classList.toggle('deck-all', on)
      body.classList.remove('deck-peek', 'deck-pin')
      if (on) { buildGrid(); grid.querySelector('.is-cur')?.scrollIntoView({ block: 'center' }) }
    }

    // ---------- PDF: every slide on its own 16:9 page (Chrome; Safari prints A4) ----------
    function toast(html) {
      const t = el('div', 'deck-toast', html)
      body.append(t)
      setTimeout(() => t.remove(), 4500)
    }
    pdfBtn.onclick = e => {
      e.stopPropagation()
      const ua = navigator.userAgent
      if (/Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox/.test(ua)) return toast(u().safari)
      toast(u().pdfTip)
      setTimeout(() => print(), 350)
    }
    addEventListener('beforeprint', () => {
      body.classList.add('deck-print')
      slides.forEach(s => { s.classList.add('is-on'); s.querySelectorAll('.deck-st-hide').forEach(x => x.classList.remove('deck-st-hide')) })
    })
    addEventListener('afterprint', () => { body.classList.remove('deck-print'); show(cur) })

    // ---------- pop-over (product photos, zoom …) ----------
    function pop(html, cls = '') {
      closePop()
      const p = el('div', `deck-pop ${cls}`, `<div class="deck-pop-box" role="dialog" aria-modal="true">
        <button class="deck-pop-x" aria-label="${u().close}">×</button>${html}</div>`)
      p.addEventListener('click', e => { if (e.target === p || e.target.closest('.deck-pop-x')) closePop() })
      body.classList.remove('deck-peek')
      body.append(p)
      return p
    }
    function closePop() { document.querySelectorAll('.deck-pop').forEach(p => p.remove()) }

    // ---------- keys ----------
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key
      if (document.querySelector('.deck-pop')) { if (k === 'Escape') closePop(); opt.onPopKey?.(e); return }
      if (has('deck-all') && !['g', 'G', 'Escape'].includes(k)) return
      if ([' ', 'Enter'].includes(k) && e.target.closest?.('button, a')) return
      if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next() }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev() }
      else if (k === 'Home') go(0)
      else if (k === 'End') go(slides.length - 1)
      else if (k === 'f' || k === 'F') document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.().catch(() => {})
      else if (k === 'g' || k === 'G') all()
      else if (k === 't' || k === 'T') pin()
      else if ((k === 'l' || k === 'L') && langs.length > 1) setLang(langs[(langs.indexOf(lang) + 1) % langs.length])
      else if (k === 'Escape') { all(false); pin(false) }
    })
    addEventListener('resize', () => { fit(); if (has('deck-all')) sizeGrid() })

    // ---------- go ----------
    const q = new URLSearchParams(location.search)
    let saved = null
    try { saved = localStorage.getItem(`deck-lang:${location.pathname}`) } catch {}
    setLang(q.get('lang') || saved || langs[0])
    fit()
    show(Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.slice(1), 10) || 1) - 1)))
    if (q.has('all')) all(true)
    return { go, show, next, prev, slides, pop, closePop, setLang, get cur() { return cur }, get lang() { return lang }, calm }
  }

  return { start, tx, calm }
})()
