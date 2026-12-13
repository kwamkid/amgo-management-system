// Hape Family Room hotel deck: theme slides from one data list, stage scaling, navigation, Pepe wipe,
// photo thumbs, before/after slider, lightbox. Same stage model as /hape/influencer/jadore.html.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const IMG = 'family-room/img/'
const TOY = '../../pricelist/img/hape/lg/'
const imgs = (k, n) => (Array.isArray(n) ? n : Array.from({ length: n }, (_, i) => i + 1)).map(i => `${IMG}${k}-${i}.webp`)

// toys per room from Hape's package list (2026-10-hape-family-room-packages.xlsx); pic = we have a product photo
const T = (code, name, pic = true) => ({ code, name, pic })
const TENT = T('846933', 'เต็นท์ Hape', false)
const THEMES = [
  { key: 'foodie', name: 'Little Foodie', th: 'นักชิมตัวน้อย', bg: 'bg-red', fx: 'steam', photos: imgs('foodie', 7),
    lead: 'ครัวไม้ ตู้เย็น เตาย่าง และร้านค้าเล็ก ๆ ให้เด็กได้ช้อป ทำอาหาร แล้วชวนพ่อแม่มาปิกนิกในเต็นท์',
    door: 'เปิดประตูมาเจอ Pepe เชฟหมาน้อยกับเพื่อน ๆ รอต้อนรับอยู่',
    toys: [T('E3153', 'ตู้เย็นไม้'), T('E3152', 'ครัว Gourmet', false), T('E3127', 'เตาย่างพร้อมอาหาร'), T('E3159', 'ร้านค้าป๊อปอัป', false),
      T('E3123', 'รถเข็นช้อปปิ้ง', false), T('E3150', 'ชุดทำอาหาร'), T('E3161', 'แปลงผัก'), T('E3179', 'ตะกร้าปิกนิก'), TENT] },
  { key: 'train', name: 'Train World', th: 'โลกรถไฟ', bg: 'bg-yellow', fx: 'train', photos: imgs('train', 7),
    lead: 'โต๊ะรางรถไฟ เหมืองภูเขา ลานรถผาดโผน และชั้นโชว์รถสะสม สำหรับเด็กที่รักรถทุกคัน',
    door: 'ขบวนรถไฟกำลังแล่นเข้ามา รอนักเดินทางตัวน้อยขึ้นรถ',
    toys: [T('E9276', 'โต๊ะรถไฟ Engine No.1', false), T('E3753', 'เหมืองภูเขารถไฟ'), T('E3019', 'ลานรถผาดโผน'), T('E0490', 'บล็อกหมีขั้วโลก'),
      T('-', 'ชั้นโชว์รถสะสม', false), TENT] },
  { key: 'pink', name: 'Pink Little Princess', th: 'เจ้าหญิงน้อยสีชมพู', bg: 'bg-pink', fx: 'curtain', photos: imgs('pink', [3, 2, 1, 4, 5, 6, 7]),
    variants: [['ห้องจริง Hilton', 0], ['แบบที่ 2', 6]],
    lead: 'โลกสีชมพูของเด็กที่รักตุ๊กตา บ้านตุ๊กตาหลังใหญ่ โต๊ะแต่งตัว รถเข็นและเปลตุ๊กตา',
    door: 'Pepe กับเพื่อน ๆ ได้ข่าวว่าวันนี้จะมีเพื่อนใหม่มา เลยมารอที่หน้าประตู',
    toys: [T('E3405', 'บ้านตุ๊กตาหลังใหญ่'), T('E3219', 'โต๊ะแต่งตัว'), T('E3603', 'รถเข็นตุ๊กตา'), T('E3601', 'เปลตุ๊กตา', false),
      T('E3600', 'เก้าอี้กินข้าวตุ๊กตา', false), T('K141817BB', 'ตุ๊กตา La Bella 2 ตัว', false), TENT] },
  { key: 'green', name: 'Green Explorer', th: 'นักสำรวจป่า', bg: 'bg-green', fx: 'dino', photos: imgs('green', 6),
    lead: 'ห้องธรรมชาติ กลิ่นไม้ แสงแดดยามเช้า ม้าโยก ครัวกลางแจ้ง และบ้านในป่าของ Milo',
    door: 'ไดโนเสาร์ 3 ตัวแอบอยู่หลังพุ่มไม้หน้าห้อง ค่อย ๆ เดินเข้าไปนะ อย่าให้ตื่น',
    toys: [T('E3412', 'บ้านในป่าของ Milo'), T('E3193', 'ครัวกลางแจ้ง'), T('E1203', 'ม้าโยก 2 in 1', false), T('E3161', 'แปลงผัก'),
      T('E3824', 'รางรถไฟผจญภัยในป่า', false), T('E9196', 'เกมแมงมุม', false), TENT] },
  { key: 'music', name: 'Music', th: 'ห้องดนตรี', bg: 'bg-wood', fx: 'notes', photos: imgs('music', [2, 4, 3, 1]),
    lead: 'กลอง เปียโน ไมโครโฟน อูคูเลเล่ เครื่องดนตรีอยู่ทุกมุม ความสุขก็อยู่ทุกมุม',
    door: 'Pepe ส่งบัตรเชิญมาแล้ว คืนนี้มีคอนเสิร์ตรอให้ไปร่วมแสดง',
    toys: [T('E0632', 'ชุดกลอง'), T('E0320', 'แกรนด์เปียโน', false), T('E0337', 'ไมโครโฟน'), T('E0624', 'อูคูเลเล่มีไฟ'),
      T('E0639', 'ชุดเครื่องเคาะจังหวะ'), TENT] },
  { key: 'space', name: 'Space Watch Station', th: 'สถานีอวกาศ', bg: 'bg-navy', fx: 'rocket', photos: imgs('space', [3, 4, 1, 2]),
    lead: 'ขึ้นยานสำรวจอวกาศ วางเส้นทาง ขนสินค้า ประกอบจรวด แล้วออกไปไขความลับของจักรวาล',
    door: 'หลังประตูบานนี้ สถานีสำรวจอวกาศกำลังรอนักบินอวกาศตัวน้อย',
    toys: [T('E3021', 'จรวด 4 ชั้น'), T('E3011', 'รถเครน'), T('E3013', 'รถดั๊มพ์'), T('E9730', 'โต๊ะรางรถไฟดาวอังคาร', false),
      T('E3829', 'โต๊ะเขาวงกตรางรถไฟ', false), TENT] },
  { key: 'ocean', name: 'Ocean Adventures', th: 'ผจญภัยใต้ทะเล', bg: 'bg-blue', fx: 'fish', products: true,
    photos: [`${TOY}E1907.jpg`, `${TOY}E1214.jpg`],
    lead: 'แนวปะการัง เรือโยกของกัปตัน เกมตกปลา และหมอนปลาดาวตัวโต ห้องสีฟ้าสำหรับนักผจญภัยใต้ทะเล',
    door: 'ห้องสีฟ้าที่มีฝูงปลาว่ายรอต้อนรับ · รูปห้องจริงของธีมนี้ขอจาก Hape ได้',
    toys: [T('E1907', 'ศูนย์กิจกรรมแนวปะการัง'), T('E1214', 'เรือโยกของกัปตัน'), T('E9396', 'เกมตกปลาหลากสี', false),
      T('E8041', 'ชุดตกปลาริมทะเล 3 ชุด', false), T('B42047', 'หมอนปลาดาวตัวใหญ่', false), TENT] },
]
const FX = {
  steam: '<i class="puff"></i><i class="puff"></i><i class="puff"></i><i class="pot">🍲</i>',
  train: '<i class="track"></i><i class="loco"><span class="car c4"></span><span class="car c3"></span><span class="car c2"></span><span class="car c1"></span></i>',
  curtain: '<i class="cur l"></i><i class="cur r"></i><i class="heart">💗</i><i class="heart">💗</i><i class="heart">💗</i>',
  dino: '<i class="dino n1">🦕</i><i class="dino n2">🦖</i><i class="dino n3">🦕</i><i class="bush b1"></i><i class="bush b2"></i><i class="bush b3"></i>',
  notes: '<i class="note-i">♪</i><i class="note-i">♫</i><i class="note-i">♪</i><i class="note-i">♫</i>',
  rocket: '<i class="planet p1"></i><i class="planet p2"></i><i class="rocket">🚀</i>',
  fish: '<i class="fish f1">🐠</i><i class="fish f2">🐟</i><i class="fish f3">🐡</i><i class="bub u1"></i><i class="bub u2"></i><i class="bub u3"></i>',
}
const LINEN = 'ชุดผ้าและของแต่งห้อง: ผ้าคลุมเตียง หมอนอิง พรมเล่น ผ้าเช็ดตัวปักโลโก้ ภาพแขวน ที่วัดส่วนสูง สติกเกอร์ประตูและห้องน้ำ'

function themeSlide(m, i) {
  const chips = m.toys.map(t => t.pic
    ? `<span class="toy-chip"><img src="${TOY}${t.code}.jpg" alt="Hape ${t.name}" loading="lazy">${t.name}</span>`
    : `<span class="toy-chip no-img">${t.name}</span>`).join('')
  const variants = m.variants ? `<div class="variant rv d3">${m.variants.map(([l, k], n) =>
    `<button data-jump="${k}" class="${n ? '' : 'is-sel'}">${l}</button>`).join('')}</div>` : ''
  return `<section class="slide s-theme ${m.bg}" data-theme="${m.key}">
    <div class="fx fx-${m.fx === 'curtain' ? 'curtain' : m.fx}">${FX[m.fx]}</div>
    <div class="show${m.products ? ' products' : ''} pop d1">
      <div class="main"><img src="${m.photos[0]}" alt="Hape Family Room ธีม ${m.name}"></div>
      <div class="thumbs">${m.photos.map((p, k) => `<button class="${k ? '' : 'is-sel'}" data-src="${p}"><img src="${p}" alt="" loading="lazy"></button>`).join('')}</div>
    </div>
    <div class="stack">
      <div class="tag-row rv d2"><span class="tag">ธีม ${i + 1} / ${THEMES.length}</span><span class="tag">${m.th}</span></div>
      <h2 class="h2 rv d2">${m.name}</h2>
      ${variants}
      <p class="body rv d3">${m.lead}</p>
      <p class="note rv d4">🚪 ${m.door}</p>
      <div class="inroom rv d5">${chips}</div>
      <p class="linen rv d6">${LINEN}</p>
    </div>
  </section>`
}

// ---------- build ----------
const stage = document.querySelector('.stage')
document.querySelector('[data-themes]').outerHTML = THEMES.map(themeSlide).join('')
document.querySelector('[data-theme-grid]').innerHTML = `<div class="theme-card intro rv d2"><p class="title">ทุกธีมมี</p><p class="body">ของเล่น Hape · ชุดผ้า · ของแต่งห้องน้ำ · สติกเกอร์ประตู</p><p class="note">กดการ์ดเพื่อดูธีมนั้น</p></div>`
  + THEMES.map((m, k) => `<button class="theme-card wiggle rv d${Math.min(k + 3, 8)}" data-goto-theme="${m.key}"><img src="${m.photos[0]}" alt="${m.name}" loading="lazy">
    <span class="label">${m.name}<small>${m.th}</small></span></button>`).join('')
const cases = Array.from({ length: 8 }, (_, i) => `<img src="${IMG}case-${i + 1}.webp" alt="ห้อง Hape Family Room ในโรงแรม" loading="lazy">`).join('')
document.querySelector('[data-marquee]').innerHTML = cases + cases
document.querySelector('[data-minigrid]').innerHTML = [1, 2, 7].map(n => `<img src="${IMG}public-${n}.webp" alt="โซนเล่นส่วนกลาง Hape" loading="lazy">`).join('')

const slides = [...stage.querySelectorAll('.slide')]
slides.forEach(s => {
  if (s.matches('.s-cover, .s-thanks')) return
  s.insertAdjacentHTML('afterbegin', '<img class="brand" src="../../pricelist/brand/hape.png" alt="Hape"><span class="brand-r eyebrow">Family Room</span>')
})
const progress = document.querySelector('.progress')
const count = document.querySelector('.count')
progress.max = slides.length - 1
let cur = -1
let busy = false
const wipe = stage.querySelector('.wipe')
const WIPES = ['', 'w-pink', 'w-yellow', 'w-green', 'w-blue']

function fit() {
  stage.style.transform = `scale(${Math.min(innerWidth / 1600, innerHeight / 900)})`
}
function show(n) {
  slides.forEach((el, k) => el.classList.toggle('is-on', k === n))
  cur = n
  progress.value = n
  count.textContent = `${n + 1} / ${slides.length}`
  history.replaceState(null, '', `#${n + 1}`)
  slides[n].querySelectorAll('[data-count]').forEach(countUp)
}
// a colour circle with Pepe sweeps over, then the next slide's pieces bounce in
async function go(n) {
  n = Math.max(0, Math.min(slides.length - 1, n))
  if (n === cur || busy) return
  if (calm) return show(n)
  busy = true
  const fwd = n > cur
  const from = fwd ? '100% 50%' : '0% 50%'
  const to = fwd ? '0% 50%' : '100% 50%'
  wipe.className = `wipe ${WIPES[n % WIPES.length]}`
  await wipe.animate([{ clipPath: `circle(0% at ${from})` }, { clipPath: `circle(150% at ${from})` }],
    { duration: 480, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }).finished
  wipe.querySelector('img').animate([{ scale: '.6', rotate: '-10deg' }, { scale: '1.15', rotate: '6deg' }, { scale: '1', rotate: '0deg' }], { duration: 420, easing: 'ease-out' })
  stage.style.setProperty('--enter', '.4s')
  show(n)
  await new Promise(r => setTimeout(r, 240))
  await wipe.animate([{ clipPath: `circle(150% at ${to})` }, { clipPath: `circle(0% at ${to})` }],
    { duration: 480, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }).finished
  busy = false
}
function countUp(el) {
  const end = +el.dataset.count
  let k = 0
  const id = setInterval(() => {
    k++
    el.textContent = Math.round(end * (1 - Math.pow(1 - k / 30, 3)))
    if (k >= 30) clearInterval(id)
  }, 40)
}
function bounce(el) {
  if (calm) return
  el.animate([{ scale: '1 1' }, { scale: '1.2 .8' }, { scale: '.9 1.12' }, { scale: '1 1' }], { duration: 600, easing: 'ease-out' })
}
function setPhoto(slide, k) {
  const btns = [...slide.querySelectorAll('.thumbs button')]
  const b = btns[k]
  if (!b) return
  btns.forEach(x => x.classList.toggle('is-sel', x === b))
  const img = slide.querySelector('.main img')
  img.src = b.dataset.src
  img.style.animation = 'none'; img.offsetWidth; img.style.animation = ''
  slide.querySelectorAll('.variant button').forEach(v => v.classList.toggle('is-sel', +v.dataset.jump <= k &&
    ![...slide.querySelectorAll('.variant button')].some(o => +o.dataset.jump > +v.dataset.jump && +o.dataset.jump <= k)))
}

// ---------- events ----------
addEventListener('resize', fit)
addEventListener('keydown', e => {
  if (!lightbox.hidden) { if (e.key === 'Escape') lightbox.hidden = true; return }
  if ([' ', 'Enter'].includes(e.key) && e.target.closest?.('.menu, .ui')) return
  if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(cur + 1) }
  if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(cur - 1) }
  if (e.key === 'Home') go(0)
  if (e.key === 'End') go(slides.length - 1)
  if (e.key === 'f' || e.key === 'F') fullscreen()
  if (e.key === 'Escape') toggleMenu(false)
})
let x0 = null
addEventListener('touchstart', e => { x0 = e.target.closest('[data-ba]') ? null : e.touches[0].clientX }, { passive: true })
addEventListener('touchend', e => {
  if (x0 === null) return
  const dx = e.changedTouches[0].clientX - x0
  if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1))
  x0 = null
})

const lightbox = document.querySelector('.lightbox')
lightbox.onclick = () => (lightbox.hidden = true)
stage.addEventListener('click', e => {
  const th = e.target.closest('.thumbs button')
  if (th) return setPhoto(th.closest('.slide'), [...th.parentElement.children].indexOf(th))
  const v = e.target.closest('[data-jump]')
  if (v) return setPhoto(v.closest('.slide'), +v.dataset.jump)
  const card = e.target.closest('[data-goto-theme]')
  if (card) return go(slides.findIndex(s => s.dataset.theme === card.dataset.gotoTheme))
  const pick = e.target.closest('[data-ba-pick] button')
  if (pick) {
    pick.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('is-sel', b === pick))
    ba.querySelector('.before').src = pick.dataset.b
    ba.querySelector('.after').src = pick.dataset.a
    return
  }
  const zoom = e.target.closest('.main img, .minigrid img')
  if (zoom) { lightbox.querySelector('img').src = zoom.src; lightbox.hidden = false; return }
  const toy = e.target.closest('.blk, .peek, .peek-static, .toy-chip, .stat-box')
  if (toy) bounce(toy)
})

// before/after: drag the handle
const ba = document.querySelector('[data-ba]')
function cut(e) {
  const r = ba.getBoundingClientRect()
  const p = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100))
  ba.style.setProperty('--cut', `${p}%`)
}
ba.addEventListener('pointerdown', e => { ba.setPointerCapture(e.pointerId); cut(e) })
ba.addEventListener('pointermove', e => { if (ba.hasPointerCapture(e.pointerId)) cut(e) })

// theme photos change by themselves every 4 s while the slide is open
setInterval(() => {
  const s = slides[cur]
  if (!s || !s.matches('.s-theme') || calm) return
  const btns = s.querySelectorAll('.thumbs button')
  const k = [...btns].findIndex(b => b.classList.contains('is-sel'))
  setPhoto(s, (k + 1) % btns.length)
}, 4000)

function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen?.()
}
document.querySelector('[data-prev]').onclick = () => go(cur - 1)
document.querySelector('[data-next]').onclick = () => go(cur + 1)
document.querySelector('[data-full]').onclick = fullscreen
document.querySelector('[data-home]').onclick = () => go(0)

const menu = document.querySelector('.menu')
const menuBtn = document.querySelector('[data-menu]')
menu.innerHTML = slides.map((s, k) => {
  const h = s.querySelector('h1, h2')
  const name = s.matches('.s-cover') ? 'หน้าปก' : h ? h.textContent : ''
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

fit()
show(Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.slice(1), 10) || 1) - 1)))
