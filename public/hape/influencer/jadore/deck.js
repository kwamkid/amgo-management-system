// J'adore influencer deck: product slides from one data list, stage scaling, navigation, squish + colour swap, clips.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const IMG = 'jadore/img/'
const VID = 'jadore/video/'
const COLOUR = {
  clear: ['ใส', 'Clear'], green: ['เขียว', 'Green'], pink: ['ชมพู', 'Pink'], blue: ['ฟ้า', 'Blue'], orange: ['ส้ม', 'Orange'],
  purple: ['ม่วง', 'Purple'], yellow: ['เหลือง', 'Yellow'], golden: ['ทอง', 'Gold'], teal: ['เขียวอมฟ้า', 'Teal'],
}
// one row per model we sell (C1). img = cutout file per colour; dot = swatch colour class
const MODELS = [
  { key: 'glitter', code: '854516', name: 'Glitter Cloud', bg: 'bg-purple', video: 'glitter',
    th: 'ก้อนเมฆหน้ายิ้ม ใสวิ้งมีกากเพชร ขนาดพอดีมือ', en: 'A smiling cloud, clear and full of glitter, just the right size for your palm.',
    pts: [['เมฆหน้ายิ้มตัวใส กากเพชรวิ้งทุกมุม', 'Clear smiley cloud with sparkling glitter'], ['บีบ ยืด แล้วค่อย ๆ คืนรูป', 'Squeeze, stretch, slowly springs back'], ['5 สี น่าสะสมครบเซ็ต', '5 colours to collect']],
    colours: [['golden', '854516-golden'], ['teal', '854516-teal'], ['blue', '854516-blue'], ['pink', '854516-pink'], ['yellow', '854516-yellow']],
    minis: ['glitter-hand', '854516-box-pink'] },
  { key: 'funcube', code: '852421', name: 'Fun Cube', bg: 'bg-blue', video: 'funcube',
    th: 'ก้อนเจลใสเหมือนก้อนน้ำแข็ง นุ่ม เด้ง ดึงยืดได้', en: 'A clear jelly cube like an ice block: soft, bouncy and stretchy.',
    pts: [['ใสเหมือนน้ำแข็ง แต่บีบได้ นุ่มมือ', 'Looks like ice, feels soft'], ['ดึงยืดได้ไกล เนื้อเหมือนแป้งโด', 'Pulls long, dough-like texture'], ['ทรงสี่เหลี่ยม วางบนโต๊ะเรียนสวย', 'Cube shape, cute on any desk']],
    colours: [['blue', '852421-blue'], ['clear', '852421-clear'], ['green', '852421-green'], ['pink', '852421-pink'], ['orange', '852421-orange']],
    minis: ['852421-box'] },
  { key: 'glow', code: '854522', name: 'Glow Squish', bg: 'bg-deep', video: 'glow',
    th: 'ลูกบอลมีเม็ดบีดข้างใน เรืองแสงในที่มืด', en: 'A beaded ball that glows in the dark.',
    pts: [['ปิดไฟแล้วเรืองแสง เล่นได้ทั้งกลางวันกลางคืน', 'Glows when the lights go off'], ['เม็ดบีดข้างในให้สัมผัสกรุบ ๆ', 'Beads inside for extra texture'], ['5 สีสดใส', '5 bright colours']],
    colours: [['purple', '854522-purple'], ['blue', '854522-blue'], ['green', '854522-green'], ['pink', '854522-pink'], ['orange', '854522-orange']],
    minis: ['glow', '854522-box-purple'] },
  { key: 'spiky', code: '852434', name: 'Spiky Orb', bg: 'bg-vivid', video: 'spiky',
    th: 'ลูกบอลหนามนิ่มรอบตัว ข้างในมีกากเพชร', en: 'A ball covered in soft spikes, with glitter inside.',
    pts: [['หนามนิ่ม บีบแล้วหนามยืดออก', 'Soft spikes stretch out as you squeeze'], ['กากเพชรด้านในวิ้งตอนโดนแสง', 'Glitter inside catches the light'], ['หนามนิ่มนวดมือ บีบเพลินไม่รู้เบื่อ', 'Soft spikes massage your palm']],
    colours: [['pink', '852434-pink'], ['blue', '852434-blue'], ['purple', '852434-purple'], ['orange', '852434-orange'], ['green', '852434-green']],
    minis: ['spiky-squeeze', 'spiky-stretch', 'spiky-poke'] },
  { key: 'magic', code: '852427', name: 'Magic Orb', bg: 'bg-purple', video: 'magicorb',
    th: 'ลูกบอลใส กากเพชรลอยอยู่ข้างใน เด้งเหมือนเยลลี่', en: 'A clear ball with floating glitter and a bouncy, jelly-like feel.',
    pts: [['กากเพชรลอยอยู่ในลูกบอลใส', 'Glitter floats inside a clear ball'], ['บีบแล้วยืด ปล่อยแล้วคืนรูป', 'Squeezes flat, bounces back'], ['ถ่ายคลิป slow-mo สวยมาก', 'Looks amazing in slow motion']],
    colours: [['clear', '852427-clear'], ['green', '852427-green'], ['purple', '852427-purple'], ['blue', '852427-blue'], ['orange', '852427-orange']],
    minis: ['magic-orb-squeeze', 'magic-orb-stretch', 'magic-orb-poke'] },
  { key: 'gum', code: '852441', name: 'Gum Droppable', bg: 'bg-lime', video: 'gum',
    th: 'ทรงลูกกวาดกัมดรอป ผิวเหมือนเคลือบน้ำตาล เนื้อหนึบ', en: 'A gumdrop shape with a sugar-coated look and a chewy squeeze.',
    pts: [['หน้าตาเหมือนขนมกัมดรอปจริง', 'Looks just like a real gumdrop'], ['เนื้อแน่น บีบแล้วหนึบมือ', 'Dense and satisfyingly chewy'], ['4 สีพาสเทลสดใส', '4 candy colours']],
    colours: [['pink', '852441-pink'], ['blue', '852441-blue'], ['purple', '852441-purple'], ['orange', '852441-yellow']],
    minis: ['gum-squeeze', 'gum-stretch', 'gum-poke'] },
  { key: 'dino', code: '852458', name: 'Cloud Dino & Unicorn', bg: 'bg-deep', video: 'dino',
    th: 'ไดโนเสาร์และยูนิคอร์นตัวนิ่ม มีกากเพชรในตัว', en: 'A soft dinosaur and unicorn, filled with glitter.',
    pts: [['ทีมไดโน หรือทีมยูนิคอร์น?', 'Team Dino or Team Unicorn?'], ['บีบแล้วค่อย ๆ คืนรูป', 'Squeeze it, watch it slowly recover'], ['ตัวโตกว่ารุ่นอื่น กล่องสวยน่าให้เป็นของขวัญ', 'Bigger size, gift-ready box']],
    colours: [['pink', '852458-unicorn-pink', ['ยูนิคอร์นชมพู', 'Unicorn pink']], ['blue', '852458-unicorn-blue', ['ยูนิคอร์นฟ้า', 'Unicorn blue']],
      ['green', '852458-dino-green', ['ไดโนเขียว', 'Dino green']], ['blue', '852458-dino-blue', ['ไดโนฟ้า', 'Dino blue']]],
    minis: ['dino-squeeze', 'dino-stretch', 'dino-poke'] },
]

const t = (th, en) => `<span lang="th">${th}</span><span lang="en">${en}</span>`

function productSlide(m, i) {
  const [c0, f0, l0] = m.colours[0]
  const label = (c, l) => (l ? t(l[0], l[1]) : t(...COLOUR[c]))
  return `<section class="slide s-product ${m.bg}" data-key="${m.key}" data-bg="${m.key === 'dino' ? 'dino' : 'bg-' + m.video}">
    <div class="rv">
      <img class="toy float hero-toy" src="${IMG}${f0}.webp" alt="J'adore ${m.name}">
      <div class="shadow"></div>
      <div class="swatches">${m.colours.map(([c, f, l], k) =>
        `<button class="sw c-${c}${k ? '' : ' is-sel'}" data-img="${IMG}${f}.webp" aria-label="${l ? l[1] : COLOUR[c][1]}"><span hidden>${label(c, l)}</span></button>`).join('')}</div>
      <div class="colour-name">${label(c0, l0)}</div>
    </div>
    <div class="stack">
      <div class="tag-row rv d1"><span class="tag">${String(i + 1).padStart(2, '0')} / 07</span><span class="tag">฿249</span></div>
      <h2 class="h2 rv d2">${m.name}</h2>
      <p class="lead rv d3">${t(m.th, m.en)}</p>
      <ul class="points rv d4">${m.pts.map(p => `<li>${t(p[0], p[1])}</li>`).join('')}</ul>
      <div class="minis rv d5">${m.minis.map(f => `<img class="toy" src="${IMG}${f}.webp" alt="${m.name}">`).join('')}</div>
    </div>
    <div class="clip pop d3"><video src="${VID}${m.video}.mp4" poster="${VID}${m.video}.jpg" muted loop playsinline preload="none"></video>
      <span class="sound">${t('🔇 แตะเพื่อเปิดเสียง', '🔇 Tap for sound')}</span></div>
  </section>`
}

// ---------- build ----------
const stage = document.querySelector('.stage')
document.querySelector('[data-products]').outerHTML = MODELS.map(productSlide).join('')
const slides = [...stage.querySelectorAll('.slide')]
// logo + tagline on every slide except the cover / thank-you (black logo on light slides)
slides.forEach(s => {
  if (s.matches('.s-cover, .s-thanks')) return
  const light = s.matches('.bg-lime, .bg-paper')
  s.insertAdjacentHTML('afterbegin', `<img class="brand" src="${IMG}jadore-fun-logo-${light ? 'black' : 'white'}.webp" alt="J'adore FUN"><span class="brand-r eyebrow">Escape to fun</span>`)
})
const progress = document.querySelector('.progress')
const count = document.querySelector('.count')
progress.max = slides.length - 1
let cur = -1

function fit() {
  const s = Math.min(innerWidth / 1600, innerHeight / 900)
  stage.style.transform = `scale(${s})`
}

const SMILE = '<svg class="b-smile" viewBox="0 0 60 30"><path d="M6 6 Q30 34 54 6"/></svg>'
const buddy = cls => `<div class="buddy ${cls}"><div class="b-body"><div class="eyes"><i class="eye"><b></b></i><i class="eye"><b></b></i></div>${SMILE}</div></div>`
const COLOURS = ['b-lime', 'b-pink', 'b-blue', 'b-orange', 'b-teal', 'b-purple']
// each slide gets a moving colour layer, two smile arcs and 2–3 smiley buddies around the edges
slides.forEach((s, i) => {
  const c = k => COLOURS[(i * 2 + k) % COLOURS.length]
  const spots = s.matches('.s-product') ? ['bu4 small', 'bu2 small'] : s.matches('.s-cover, .s-thanks') ? ['bu4', 'bu3 small'] : ['bu1', 'bu2 small', 'bu3 small']
  const bg = s.dataset.bg ? `<video class="bgv" src="${VID}${s.dataset.bg}.mp4" muted loop playsinline preload="none"></video><i class="tint"></i>` : ''
  s.insertAdjacentHTML('afterbegin', `<div class="fx">${bg}<i class="glow g1"></i><i class="glow g2"></i><i class="glow g3"></i>
    <svg class="arc a1" viewBox="0 0 520 140"><path d="M20 20 Q260 220 500 20"/></svg>
    <svg class="arc a2" viewBox="0 0 520 140"><path d="M20 20 Q260 220 500 20"/></svg>
    ${spots.map((p, k) => buddy(`${p} ${c(k)} d${5 + k * 2}`)).join('')}</div>`)
})
const wipe = stage.querySelector('.wipe')
wipe.innerHTML = buddy('')
const WIPES = ['w-lime', 'w-pink', 'w-vivid', 'w-blue']
let busy = false

function show(n) {
  slides.forEach((el, k) => {
    el.classList.toggle('is-on', k === n)
    el.classList.toggle('is-out', false)
    el.querySelectorAll('video').forEach(v => (k === n ? (v.preload = 'auto', v.play().catch(() => {})) : (v.pause(), (v.muted = true))))
  })
  cur = n
  progress.value = n
  count.textContent = `${n + 1} / ${slides.length}`
  history.replaceState(null, '', `#${n + 1}`)
  slides[n].querySelectorAll('[data-count]').forEach(countUp)
}

// in/out: pieces leave, a smiley colour circle sweeps over, the next slide's pieces bounce in
async function go(n) {
  n = Math.max(0, Math.min(slides.length - 1, n))
  if (n === cur || busy) return
  if (calm) return show(n)
  busy = true
  const fwd = n > cur
  const from = fwd ? '100% 50%' : '0% 50%'
  const to = fwd ? '0% 50%' : '100% 50%'
  slides[cur].classList.add('is-out')
  wipe.className = `wipe ${WIPES[n % WIPES.length]}`
  const face = wipe.querySelector('.buddy')
  await wipe.animate([{ clipPath: `circle(0% at ${from})` }, { clipPath: `circle(150% at ${from})` }],
    { duration: 520, delay: 180, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }).finished
  face.animate([{ scale: '.6' }, { scale: '1.25 .8' }, { scale: '.9 1.1' }, { scale: '1' }], { duration: 420, easing: 'ease-out' })
  stage.style.setProperty('--enter', '.45s')
  show(n)
  await new Promise(r => setTimeout(r, 260))
  await wipe.animate([{ clipPath: `circle(150% at ${to})` }, { clipPath: `circle(0% at ${to})` }],
    { duration: 520, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }).finished
  busy = false
}

// eyes follow the pointer
addEventListener('pointermove', e => {
  document.querySelectorAll('.is-on .eye b, .wipe .eye b').forEach(b => {
    const r = b.parentElement.getBoundingClientRect()
    const a = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2))
    const d = r.width * 0.22
    b.style.transform = `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px)`
  })
})

function countUp(el) {
  const end = +el.dataset.count
  let k = 0
  const id = setInterval(() => {
    k++
    el.textContent = Math.round(end * (1 - Math.pow(1 - k / 30, 3)))
    if (k >= 30) clearInterval(id)
  }, 40)
}

function squish(el) {
  if (calm) return
  el.animate([{ scale: '1 1' }, { scale: '1.28 .7' }, { scale: '.86 1.16' }, { scale: '1.06 .95' }, { scale: '1 1' }],
    { duration: 700, easing: 'ease-out' })
}

// ---------- events ----------
addEventListener('resize', fit)
addEventListener('keydown', e => {
  if ([' ', 'Enter'].includes(e.key) && e.target.closest?.('.menu, .ui')) return // let focused buttons click
  if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(cur + 1) }
  if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(cur - 1) }
  if (e.key === 'Home') go(0)
  if (e.key === 'End') go(slides.length - 1)
  if (e.key === 'f' || e.key === 'F') fullscreen()
  if (e.key === 'Escape') toggleMenu(false)
  if (e.key === 'm' || e.key === 'M') toggleMenu(menu.hidden)
})
let x0 = null
addEventListener('touchstart', e => (x0 = e.touches[0].clientX), { passive: true })
addEventListener('touchend', e => {
  if (x0 === null) return
  const dx = e.changedTouches[0].clientX - x0
  if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1))
  x0 = null
})

stage.addEventListener('click', e => {
  const sw = e.target.closest('.sw')
  if (sw) {
    const slide = sw.closest('.slide')
    slide.querySelectorAll('.sw').forEach(b => b.classList.toggle('is-sel', b === sw))
    const img = slide.querySelector('.hero-toy')
    img.src = sw.dataset.img
    slide.querySelector('.colour-name').innerHTML = sw.querySelector('span').innerHTML
    squish(img)
    return
  }
  const clip = e.target.closest('.clip')
  if (clip) {
    const v = clip.querySelector('video')
    v.muted = !v.muted
    clip.querySelector('.sound').innerHTML = v.muted ? t('🔇 แตะเพื่อเปิดเสียง', '🔇 Tap for sound') : t('🔊 เปิดเสียงอยู่', '🔊 Sound on')
    return
  }
  const toy = e.target.closest('.toy, .buddy')
  if (toy) squish(toy)
})

function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen?.()
}
function setLang(l) {
  document.documentElement.dataset.lang = l
  document.documentElement.lang = l
  localStorage.setItem('jadore-deck-lang', l)
  document.querySelector('[data-lang-btn]').textContent = l === 'th' ? 'EN' : 'TH'
}
document.querySelector('[data-prev]').onclick = () => go(cur - 1)
document.querySelector('[data-next]').onclick = () => go(cur + 1)
document.querySelector('[data-full]').onclick = fullscreen
document.querySelector('[data-home]').onclick = () => go(0)

// slide picker: the counter opens a list of every slide
const menu = document.querySelector('.menu')
const menuBtn = document.querySelector('[data-menu]')
menu.innerHTML = slides.map((s, k) => {
  const h = s.querySelector('h1, h2')
  const name = h ? h.innerHTML.replace(/<br>/g, ' ') : s.matches('.s-cover') ? t('หน้าปก', 'Cover') : t('ขอบคุณ', 'Thank you')
  return `<button data-go="${k}"><b>${k + 1}</b><span>${name}</span></button>`
}).join('')
function toggleMenu(open) {
  menu.hidden = !open
  menuBtn.setAttribute('aria-expanded', open)
  if (open) menu.querySelectorAll('[data-go]').forEach(b => b.classList.toggle('is-cur', +b.dataset.go === cur))
}
menuBtn.onclick = e => { e.stopPropagation(); toggleMenu(menu.hidden) }
menu.onclick = e => {
  const b = e.target.closest('[data-go]')
  if (!b) return
  toggleMenu(false)
  go(+b.dataset.go)
}
addEventListener('click', e => { if (!menu.hidden && !e.target.closest('.menu')) toggleMenu(false) })
document.querySelector('[data-lang-btn]').onclick = () => setLang(document.documentElement.dataset.lang === 'th' ? 'en' : 'th')

setLang(new URLSearchParams(location.search).get('lang') || localStorage.getItem('jadore-deck-lang') || 'th')
fit()
show(Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.slice(1), 10) || 1) - 1)))
