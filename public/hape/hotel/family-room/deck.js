// Hape Family Room hotel deck: theme slides from one data list, Pepe wipe, photo thumbs, before/after slider, toy
// pop-over with every angle from aoo (img/toys, fetched by scripts/aoo-images.mjs). Controls, keys, thumbnails,
// overview and languages come from the central engine /deck/deck.js.
const { tx } = Deck
const IMG = 'family-room/img/'
const TOYS = `${IMG}toys/`
const LANGS = ['th', 'en', 'zh', 'ja']
const L = (th, en, zh, ja) => ({ th, en, zh, ja })
// toy pictures = aoo URLs (scripts/aoo-images.mjs --urls → img/toys/urls.json)
const toyPics = await fetch(`${TOYS}urls.json`).then(r => r.json()).catch(() => ({}))
// Play Area slide: picture URLs straight from aoo (scripts/aoo-images.mjs --urls), spec from the Hape price list
const venueUrls = await fetch(`${IMG}venue/urls.json`).then(r => r.json()).catch(() => ({}))
const VENUE = {
  E3145: [3, 8, 15, '97×97×37'], E3405: [3, 10, 29, '80.2×72.2×29'], E3233: [3, 8, 50, '80×79.5×31'], E3000: [3, 8, 40, '55×81×28'],
  E3023: [3, 10, 13, '60×58.3×30'], E3021: [3, 10, 22, '47.8×74×47.8'], E3019: [3, 10, 3, '57.2×59×40'], E3209: [3, 8],
  E3219: [3, 8, 14, '33.4×41×21.5'], E3234: [2, 8, 10, '46×58×35.6'],
}
const imgs = (k, n) => (Array.isArray(n) ? n : Array.from({ length: n }, (_, i) => i + 1)).map(i => `${IMG}${k}-${i}.webp`)

// toys per room from Hape's package list (2026-10-hape-family-room-packages.xlsx)
const T = (code, name) => ({ code, name })
const TENT = T('846933', L('เต็นท์ Hape', 'Hape tent', 'Hape 帐篷', 'Hape テント'))
const THEMES = [
  { key: 'foodie', name: 'Little Foodie', bg: 'bg-red', fx: 'steam', photos: imgs('foodie', 7),
    sub: L('นักชิมตัวน้อย', 'Little chefs', '小小美食家', '小さなシェフ'),
    lead: L('ครัวไม้ ตู้เย็น เตาย่าง และร้านค้าเล็ก ๆ ให้เด็กได้ช้อป ทำอาหาร แล้วชวนพ่อแม่มาปิกนิกในเต็นท์',
      'A wooden kitchen, fridge, grill and a little shop: kids shop, cook, then invite mum and dad to a picnic in the tent.',
      '木制厨房、冰箱、烧烤架和小商店，孩子们购物、做饭，再邀请爸爸妈妈到帐篷里野餐。',
      '木のキッチン、冷蔵庫、グリル、小さなお店。お買い物して料理して、テントでパパとママとピクニック。'),
    door: L('เปิดประตูมาเจอ Pepe เชฟหมาน้อยกับเพื่อน ๆ รอต้อนรับอยู่', 'Open the door and Pepe the little chef and friends are waiting to welcome you.',
      '一开门，小狗厨师 Pepe 和朋友们正在等着迎接你。', 'ドアを開けると、小さなシェフ犬のペペと仲間たちがお出迎え。'),
    toys: [T('E3153', L('ตู้เย็นไม้', 'Wooden fridge', '木制冰箱', '木製冷蔵庫')), T('E3152', L('ครัว Gourmet', 'Gourmet kitchen', '美食厨房', 'グルメキッチン')),
      T('E3127', L('เตาย่างพร้อมอาหาร', 'BBQ grill set', '烧烤架套装', 'バーベキューグリル')), T('E3159', L('ร้านค้าป๊อปอัป', 'Pop-up shop', '快闪小商店', 'ポップアップショップ')),
      T('E3123', L('รถเข็นช้อปปิ้ง', 'Shopping cart', '购物车', 'ショッピングカート')), T('E3150', L('ชุดทำอาหาร', 'Cooking set', '烹饪套装', 'クッキングセット')),
      T('E3161', L('แปลงผัก', 'Vegetable garden', '菜园', '野菜畑')), T('E3179', L('ตะกร้าปิกนิก', 'Picnic basket', '野餐篮', 'ピクニックバスケット')), TENT] },
  { key: 'train', name: 'Train World', bg: 'bg-yellow', fx: 'train', photos: imgs('train', 7),
    sub: L('โลกรถไฟ', 'All aboard', '火车世界', 'トレインワールド'),
    lead: L('โต๊ะรางรถไฟ เหมืองภูเขา ลานรถผาดโผน และชั้นโชว์รถสะสม สำหรับเด็กที่รักรถทุกคัน',
      'A train table, mountain mine, stunt car park and a display shelf for collector cars, for kids who love anything on wheels.',
      '火车轨道桌、山间矿场、特技赛车场和汽车收藏展示架，献给爱车的孩子。',
      'トレインテーブル、山の鉱山、スタントパーク、ミニカーの展示棚。乗り物好きの子どもに。'),
    door: L('ขบวนรถไฟกำลังแล่นเข้ามา รอนักเดินทางตัวน้อยขึ้นรถ', 'The train is pulling in, waiting for its little passengers to climb aboard.',
      '火车正在进站，等待小乘客们上车。', '列車がホームに到着。小さな旅人の乗車を待っています。'),
    toys: [T('E9276', L('โต๊ะรถไฟ Engine No.1', 'Engine No.1 train table', 'Engine No.1 火车桌', 'Engine No.1 トレインテーブル')),
      T('E3753', L('เหมืองภูเขารถไฟ', 'Mountain mine railway', '山间矿场轨道', 'マウンテン鉱山レール')), T('E3019', L('ลานรถผาดโผน', 'Stunt car park', '特技赛车场', 'スタントカーパーク')),
      T('E0490', L('บล็อกหมีขั้วโลก', 'Polar bear blocks', '北极熊积木', 'シロクマブロック')), T('-', L('ชั้นโชว์รถสะสม', 'Car display shelf', '汽车收藏展示架', 'ミニカー展示棚')), TENT] },
  { key: 'pink', name: 'Pink Little Princess', bg: 'bg-pink', fx: 'curtain', photos: imgs('pink', [3, 2, 1, 4, 5, 6, 7]),
    sub: L('เจ้าหญิงน้อยสีชมพู', 'Little princess', '粉色小公主', 'ピンクのプリンセス'),
    variants: [[L('ห้องจริง Hilton', 'Real room at Hilton', 'Hilton 实景', 'Hilton の実例'), 0], [L('แบบที่ 2', 'Option 2', '方案二', 'プラン2'), 6]],
    lead: L('โลกสีชมพูของเด็กที่รักตุ๊กตา บ้านตุ๊กตาหลังใหญ่ โต๊ะแต่งตัว รถเข็นและเปลตุ๊กตา',
      'A pink world for doll lovers: a big dollhouse, vanity table, doll pram and cradle.',
      '属于爱娃娃孩子的粉色世界：大型娃娃屋、梳妆台、娃娃推车和摇篮。',
      '人形好きの子のためのピンクの世界。大きなドールハウス、ドレッサー、ベビーカーとゆりかご。'),
    door: L('Pepe กับเพื่อน ๆ ได้ข่าวว่าวันนี้จะมีเพื่อนใหม่มา เลยมารอที่หน้าประตู', 'Pepe and friends heard a new friend is coming today, so they are waiting at the door.',
      'Pepe 和朋友们听说今天有新朋友要来，早早在门口等候。', '今日は新しいお友だちが来ると聞いて、ペペたちがドアの前で待っています。'),
    toys: [T('E3405', L('บ้านตุ๊กตาหลังใหญ่', 'Large dollhouse', '大型娃娃屋', '大きなドールハウス')), T('E3219', L('โต๊ะแต่งตัว', 'Vanity table', '梳妆台', 'ドレッサー')),
      T('E3603', L('รถเข็นตุ๊กตา', 'Doll pram', '娃娃推车', '人形用ベビーカー')), T('E3601', L('เปลตุ๊กตา', 'Doll cradle', '娃娃摇篮', '人形用ゆりかご')),
      T('E3600', L('เก้าอี้กินข้าวตุ๊กตา', 'Doll high chair', '娃娃餐椅', '人形用ハイチェア')), T('K141817BB', L('ตุ๊กตา La Bella 2 ตัว', '2 La Bella dolls', 'La Bella 娃娃 2 个', 'La Bella 人形 2体')), TENT] },
  { key: 'green', name: 'Green Explorer', bg: 'bg-green', fx: 'dino', photos: imgs('green', 6),
    sub: L('นักสำรวจป่า', 'Forest explorer', '森林探险家', '森の探検家'),
    lead: L('ห้องธรรมชาติ กลิ่นไม้ แสงแดดยามเช้า ม้าโยก ครัวกลางแจ้ง และบ้านในป่าของ Milo',
      'A nature room with the smell of wood and morning sun: a rocking horse, outdoor kitchen and Milo\'s forest house.',
      '充满木香与晨光的自然房间：摇摇马、户外厨房和 Milo 的森林小屋。',
      '木の香りと朝の光に包まれる自然の部屋。木馬、アウトドアキッチン、ミロの森のおうち。'),
    door: L('ไดโนเสาร์ 3 ตัวแอบอยู่หลังพุ่มไม้หน้าห้อง ค่อย ๆ เดินเข้าไปนะ อย่าให้ตื่น', 'Three dinosaurs are hiding behind the bushes by the door. Tiptoe in, don\'t wake them!',
      '三只恐龙躲在门口的草丛后面，轻轻走进去，别吵醒它们哦。', 'ドアの前の茂みに恐竜が3匹かくれています。そーっと入ってね。'),
    toys: [T('E3412', L('บ้านในป่าของ Milo', 'Milo\'s forest house', 'Milo 的森林小屋', 'ミロの森のおうち')), T('E3193', L('ครัวกลางแจ้ง', 'Outdoor kitchen', '户外厨房', 'アウトドアキッチン')),
      T('E1203', L('ม้าโยก 2 in 1', '2-in-1 rocking horse', '二合一摇摇马', '2way 木馬')), T('E3161', L('แปลงผัก', 'Vegetable garden', '菜园', '野菜畑')),
      T('E3824', L('รางรถไฟผจญภัยในป่า', 'Jungle adventure railway', '丛林探险轨道', 'ジャングル冒険レール')), T('E9196', L('เกมแมงมุม', 'Spider game', '蜘蛛游戏', 'クモのゲーム')), TENT] },
  { key: 'music', name: 'Music', bg: 'bg-wood', fx: 'notes', photos: imgs('music', [2, 4, 3, 1]),
    sub: L('ห้องดนตรี', 'Music room', '音乐房', 'ミュージックルーム'),
    lead: L('กลอง เปียโน ไมโครโฟน อูคูเลเล่ เครื่องดนตรีอยู่ทุกมุม ความสุขก็อยู่ทุกมุม',
      'Drums, piano, microphone and ukulele: music in every corner, and joy in every corner too.',
      '架子鼓、钢琴、麦克风、尤克里里，处处是乐器，处处是快乐。',
      'ドラム、ピアノ、マイク、ウクレレ。どこを見ても楽器、どこを見ても笑顔。'),
    door: L('Pepe ส่งบัตรเชิญมาแล้ว คืนนี้มีคอนเสิร์ตรอให้ไปร่วมแสดง', 'Pepe has sent an invitation: tonight there\'s a concert, and you\'re on stage.',
      'Pepe 送来了邀请函：今晚有一场音乐会，等你来表演。', 'ペペから招待状が届きました。今夜はコンサート、きみも出演者です。'),
    toys: [T('E0632', L('ชุดกลอง', 'Drum set', '架子鼓', 'ドラムセット')), T('E0320', L('แกรนด์เปียโน', 'Grand piano', '三角钢琴', 'グランドピアノ')),
      T('E0337', L('ไมโครโฟน', 'Microphone', '麦克风', 'マイク')), T('E0624', L('อูคูเลเล่มีไฟ', 'Light-up ukulele', '发光尤克里里', '光るウクレレ')),
      T('E0639', L('ชุดเครื่องเคาะจังหวะ', 'Percussion set', '打击乐套装', 'パーカッションセット')), TENT] },
  { key: 'space', name: 'Space Watch Station', bg: 'bg-navy', fx: 'rocket', photos: imgs('space', [3, 4, 1, 2]),
    sub: L('สถานีอวกาศ', 'Space station', '太空站', '宇宙ステーション'),
    lead: L('ขึ้นยานสำรวจอวกาศ วางเส้นทาง ขนสินค้า ประกอบจรวด แล้วออกไปไขความลับของจักรวาล',
      'Board the explorer, plan the route, load the cargo, build the rocket, then head out to discover the secrets of the universe.',
      '登上探测飞船，规划航线、运送货物、组装火箭，出发探索宇宙的奥秘。',
      '探査船に乗りこみ、ルートを決めて荷物を運び、ロケットを組み立てて宇宙のなぞを解きに出発。'),
    door: L('หลังประตูบานนี้ สถานีสำรวจอวกาศกำลังรอนักบินอวกาศตัวน้อย', 'Behind this door, the space station is waiting for its little astronauts.',
      '这扇门后，太空探测站正在等待小小宇航员。', 'このドアの向こうで、宇宙ステーションが小さな宇宙飛行士を待っています。'),
    toys: [T('E3021', L('จรวด 4 ชั้น', '4-stage rocket', '四节火箭', '4段ロケット')), T('E3011', L('รถเครน', 'Crane truck', '吊车', 'クレーン車')),
      T('E3013', L('รถดั๊มพ์', 'Dump truck', '自卸车', 'ダンプカー')), T('E9730', L('โต๊ะรางรถไฟดาวอังคาร', 'Mars railway table', '火星轨道桌', '火星レールテーブル')),
      T('E3829', L('โต๊ะเขาวงกตรางรถไฟ', 'Railway maze table', '轨道迷宫桌', 'レール迷路テーブル')), TENT] },
  { key: 'ocean', name: 'Ocean Adventures', bg: 'bg-blue', fx: 'fish', products: true, photos: [`${TOYS}E1907-1.webp`, `${TOYS}E1214-1.webp`],
    sub: L('ผจญภัยใต้ทะเล', 'Under the sea', '海底探险', '海の冒険'),
    lead: L('แนวปะการัง เรือโยกของกัปตัน เกมตกปลา และหมอนปลาดาวตัวโต ห้องสีฟ้าสำหรับนักผจญภัยใต้ทะเล',
      'A coral reef, the captain\'s rocking boat, fishing games and a big starfish cushion: a blue room for young ocean explorers.',
      '珊瑚礁、船长摇摇船、钓鱼游戏和大海星抱枕，为小小海洋探险家准备的蓝色房间。',
      'サンゴ礁、船長のゆらゆらボート、魚つりゲーム、大きなヒトデクッション。海の探検家のための青い部屋。'),
    door: L('ห้องสีฟ้าที่มีฝูงปลาว่ายรอต้อนรับ · รูปห้องจริงของธีมนี้ขอจาก Hape ได้', 'A blue room where schools of fish swim out to greet you · real room photos available from Hape on request',
      '蓝色房间里鱼群游来迎接你 · 本主题实景照片可向 Hape 索取', '魚の群れがお出迎えする青い部屋 · このテーマの実例写真は Hape から取り寄せ可能'),
    toys: [T('E1907', L('ศูนย์กิจกรรมแนวปะการัง', 'Coral reef activity centre', '珊瑚礁益智中心', 'サンゴ礁アクティビティセンター')),
      T('E1214', L('เรือโยกของกัปตัน', 'Captain\'s rocking boat', '船长摇摇船', 'キャプテンのゆらゆらボート')), T('E9396', L('เกมตกปลาหลากสี', 'Colourful fishing game', '彩色钓鱼游戏', 'カラフル魚つりゲーム')),
      T('E8041', L('ชุดตกปลาริมทะเล 3 ชุด', 'Seaside fishing set ×3', '海边钓鱼套装 ×3', '海辺の魚つりセット×3')), T('B42047', L('หมอนปลาดาวตัวใหญ่', 'Big starfish cushion', '大海星抱枕', '大きなヒトデクッション')), TENT] },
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
const LINEN = L('ชุดผ้าและของแต่งห้อง: ผ้าคลุมเตียง หมอนอิง พรมเล่น ผ้าเช็ดตัวปักโลโก้ ภาพแขวน ที่วัดส่วนสูง สติกเกอร์ประตูและห้องน้ำ',
  'Linen and décor: bed cover, cushions, play mat, logo towels, wall art, height chart, door and bathroom stickers',
  '布草与装饰：床罩、抱枕、游戏垫、绣标毛巾、装饰画、身高尺、门贴与浴室贴',
  'リネンと装飾：ベッドカバー、クッション、プレイマット、ロゴ入りタオル、ウォールアート、身長計、ドア・バスルームのステッカー')
const THEME_WORD = L('ธีม', 'Theme', '主题', 'テーマ')
const TOY_BY_CODE = {}
THEMES.forEach(m => m.toys.forEach(t => { if (toyPics[t.code]?.length) (TOY_BY_CODE[t.code] ??= { ...t, themes: [] }).themes.push(m.name) }))

function chip(t) {
  const n = toyPics[t.code]
  return n
    ? `<button class="toy-chip" data-toy="${t.code}"><img src="${toyPics[t.code][0]}" alt="Hape ${t.name.en}" loading="lazy">${tx(t.name)}</button>`
    : `<span class="toy-chip no-img">${tx(t.name)}</span>`
}
function themeSlide(m, i) {
  const variants = m.variants ? `<div class="variant rv d3">${m.variants.map(([l, k], n) =>
    `<button data-jump="${k}" class="${n ? '' : 'is-sel'}">${tx(l)}</button>`).join('')}</div>` : ''
  return `<section class="slide s-theme ${m.bg}" data-theme="${m.key}">
    <div class="fx fx-${m.fx}">${FX[m.fx]}</div>
    <div class="show${m.products ? ' products' : ''} pop d1">
      <div class="main"><img src="${m.photos[0]}" alt="Hape Family Room ${m.name}"></div>
      <div class="thumbs">${m.photos.map((p, k) => `<button class="${k ? '' : 'is-sel'}" data-src="${p}"><img src="${p}" alt="" loading="lazy"></button>`).join('')}</div>
    </div>
    <div class="stack">
      <div class="tag-row rv d2"><span class="tag">${tx(THEME_WORD)} ${i + 1} / ${THEMES.length}</span><span class="tag">${tx(m.sub)}</span></div>
      <h2 class="h2 rv d2">${m.name}</h2>
      ${variants}
      <p class="body rv d3">${tx(m.lead)}</p>
      <p class="note rv d4">🚪 ${tx(m.door)}</p>
      <div class="inroom rv d5">${m.toys.map(chip).join('')}</div>
      <p class="linen rv d6">${tx(LINEN)}</p>
    </div>
  </section>`
}

// ---------- build ----------
const stage = document.querySelector('.stage')
document.querySelector('[data-themes]').outerHTML = THEMES.map(themeSlide).join('')
document.querySelector('[data-theme-grid]').innerHTML = `<div class="theme-card intro rv d2">
    <p class="title">${tx(L('ทุกธีมมี', 'Every theme has', '每个主题都包含', 'どのテーマにも'))}</p>
    <p class="body">${tx(L('ของเล่น Hape · ชุดผ้า · ของแต่งห้องน้ำ · สติกเกอร์ประตู', 'Hape toys · linen · bathroom décor · door stickers', 'Hape 玩具 · 布草 · 浴室装饰 · 门贴', 'Hape のおもちゃ · リネン · バスルーム装飾 · ドアステッカー'))}</p>
    <p class="note">${tx(L('กดการ์ดเพื่อดูธีมนั้น', 'Tap a card to see that theme', '点击卡片查看主题', 'カードをタップしてテーマを見る'))}</p></div>`
  + THEMES.map((m, k) => `<button class="theme-card wiggle rv d${Math.min(k + 3, 8)}" data-goto-theme="${m.key}"><img src="${m.photos[0]}" alt="${m.name}" loading="lazy">
    <span class="label">${m.name}<small>${tx(m.sub)}</small></span></button>`).join('')
const cases = Array.from({ length: 8 }, (_, i) => `<img src="${IMG}case-${i + 1}.webp" alt="Hape Family Room" loading="lazy">`).join('')
document.querySelector('[data-marquee]').innerHTML = cases + cases
document.querySelector('[data-minigrid]').innerHTML = [1, 2, 7].map(n => `<img src="${IMG}public-${n}.webp" alt="Hape play area" loading="lazy">`).join('')
stage.querySelectorAll('.slide').forEach(s => {
  if (s.matches('.s-cover, .s-thanks')) return
  const logo = s.matches('.bg-red') ? 'hape-white' : 'hape'
  s.insertAdjacentHTML('afterbegin', `<img class="brand" src="../../pricelist/brand/${logo}.png" alt="Hape"><span class="brand-r eyebrow">Family Room</span>`)
})

// a colour circle with Pepe sweeps over, then the next slide's pieces bounce in
const wipe = stage.querySelector('.wipe')
const WIPES = ['', 'w-pink', 'w-yellow', 'w-green', 'w-blue']
async function transition(from, to, show) {
  const fwd = to > from
  const a = fwd ? '100% 50%' : '0% 50%'
  const b = fwd ? '0% 50%' : '100% 50%'
  wipe.className = `wipe ${WIPES[to % WIPES.length]}`
  await wipe.animate([{ clipPath: `circle(0% at ${a})` }, { clipPath: `circle(150% at ${a})` }],
    { duration: 480, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }).finished
  wipe.querySelector('img').animate([{ scale: '.6', rotate: '-10deg' }, { scale: '1.15', rotate: '6deg' }, { scale: '1', rotate: '0deg' }], { duration: 420, easing: 'ease-out' })
  stage.style.setProperty('--enter', '.4s')
  show()
  await new Promise(r => setTimeout(r, 240))
  await wipe.animate([{ clipPath: `circle(150% at ${b})` }, { clipPath: `circle(0% at ${b})` }],
    { duration: 480, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }).finished
}

const deck = Deck.start({ stage, langs: LANGS, dict: window.FAMILY_ROOM_TEXT, transition })
const { slides } = deck

function bounce(el) {
  if (deck.calm) return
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
  const vs = [...slide.querySelectorAll('.variant button')]
  const on = vs.filter(v => +v.dataset.jump <= k).pop()
  vs.forEach(v => v.classList.toggle('is-sel', v === on))
}

// product pop-over (toys on theme slides, Play Area cards): big picture + every angle + info
function prodPop(pics, alt, info) {
  const p = deck.pop(`<div class="deck-prod">
    <div><div class="deck-prod-main"><img src="${pics[0]}" alt="${alt}"></div>
      ${pics.length > 1 ? `<div class="deck-prod-th">${pics.map((s, k) => `<button class="${k ? '' : 'is-sel'}" data-src="${s}"><img src="${s}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}</div>
    <div class="deck-prod-info">${info}</div></div>`)
  p.addEventListener('click', e => {
    const b = e.target.closest('.deck-prod-th button')
    if (!b) return
    p.querySelectorAll('.deck-prod-th button').forEach(x => x.classList.toggle('is-sel', x === b))
    p.querySelector('.deck-prod-main img').src = b.dataset.src
  })
}

function toyPop(code) {
  const t = TOY_BY_CODE[code]
  if (!t) return
  const pics = toyPics[code]
  prodPop(pics, `Hape ${t.name.en}`, `<span class="code">HAPE · ${code}</span><h3>${tx(t.name)}</h3>
      <p>${tx(THEME_WORD)}: ${t.themes.join(' · ')}</p>`)
}

const SPEC = {
  age: L('อายุ', 'Age', '适龄', '対象年齢'), yrs: L('ปี', 'yrs', '岁', '歳'),
  pcs: L('จำนวนชิ้น', 'Pieces', '件数', 'ピース数'), size: L('ขนาด', 'Size', '尺寸', 'サイズ'), cm: L('ซม.', 'cm', '厘米', 'cm'),
  more: L('ดูในแคตตาล็อก', 'See in the catalogue', '在目录中查看', 'カタログで見る'),
}
function venuePop(card) {
  const code = card.dataset.venue
  const pics = venueUrls[code]?.length ? venueUrls[code] : [card.querySelector('img').src]
  const label = card.querySelector('[data-t]')
  const name = { th: label._th || label.textContent, ...(window.FAMILY_ROOM_TEXT?.[label.dataset.t] || {}) }
  const [a1, a2, pcs, size] = VENUE[code] || []
  const row = (k, v) => `<div><dt>${tx(SPEC[k])}</dt><dd>${v}</dd></div>`
  prodPop(pics, `Hape ${name.en || ''}`, `<span class="code">HAPE · ${code}</span><h3>${tx(name)}</h3>
    <dl class="deck-prod-spec">${a1 ? row('age', `${a1}–${a2} ${tx(SPEC.yrs)}`) : ''}${pcs ? row('pcs', pcs) : ''}${size ? row('size', `${size} ${tx(SPEC.cm)}`) : ''}</dl>
    <a class="deck-prod-link" href="../all/pricelist.html#item-${code}" target="_blank" rel="noopener">${tx(SPEC.more)}</a>`)
}

stage.addEventListener('click', e => {
  const toyBtn = e.target.closest('[data-toy]')
  if (toyBtn) { bounce(toyBtn); return toyPop(toyBtn.dataset.toy) }
  const venue = e.target.closest('[data-venue]')
  if (venue) return venuePop(venue)
  const th = e.target.closest('.thumbs button')
  if (th) return setPhoto(th.closest('.slide'), [...th.parentElement.children].indexOf(th))
  const v = e.target.closest('[data-jump]')
  if (v) return setPhoto(v.closest('.slide'), +v.dataset.jump)
  const card = e.target.closest('[data-goto-theme]')
  if (card) return deck.go(slides.findIndex(s => s.dataset.theme === card.dataset.gotoTheme))
  const pick = e.target.closest('[data-ba-pick] button')
  if (pick) {
    pick.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('is-sel', b === pick))
    ba.querySelector('.before').src = pick.dataset.b
    ba.querySelector('.after').src = pick.dataset.a
    return
  }
  const zoom = e.target.closest('.main img, .minigrid img, .marquee img')
  if (zoom) return deck.pop(`<img src="${zoom.src}" alt="">`, 'is-zoom')
  const toy = e.target.closest('.blk, .peek, .peek-static, .toy-chip, .stat-box')
  if (toy) bounce(toy)
})

// before/after: drag the handle
const ba = document.querySelector('[data-ba]')
function cut(e) {
  const r = ba.getBoundingClientRect()
  ba.style.setProperty('--cut', `${Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100))}%`)
}
ba.addEventListener('pointerdown', e => { ba.setPointerCapture(e.pointerId); cut(e) })
ba.addEventListener('pointermove', e => { if (ba.hasPointerCapture(e.pointerId)) cut(e) })

// theme photos change by themselves every 4 s while the slide is open (not while a pop-over is up)
setInterval(() => {
  const s = slides[deck.cur]
  if (!s || !s.matches('.s-theme') || deck.calm || document.querySelector('.deck-pop')) return
  const btns = s.querySelectorAll('.thumbs button')
  const k = [...btns].findIndex(b => b.classList.contains('is-sel'))
  setPhoto(s, (k + 1) % btns.length)
}, 4000)
