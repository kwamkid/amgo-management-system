(function(){var el=document.getElementById('book');if(!el||!window.St)return;
var w=+el.dataset.w,h=+el.dataset.h,pages=el.querySelectorAll('.book-page'),src=[].map.call(pages,function(p){return p.querySelector('img').src});
var mh=Math.max(420,window.innerHeight-200);
var pf=new St.PageFlip(el,{width:w,height:h,size:'stretch',minWidth:260,maxWidth:Math.round(mh*w/h),minHeight:360,maxHeight:mh,
showCover:true,usePortrait:true,mobileScrollSupport:true,maxShadowOpacity:0.35,flippingTime:700});
pf.loadFromHTML(pages);
var at=document.getElementById('book-at'),seen={};
function near(i){for(var k=i-2;k<=i+5;k++)if(k>=0&&k<src.length&&!seen[k]){seen[k]=1;new Image().src=src[k]}}
function show(){var i=pf.getCurrentPageIndex(),bp=document.getElementById('book-pop');if(bp)bp.hidden=true;at.textContent=i+1;near(i);try{history.replaceState(null,'','#p'+(i+1))}catch(e){}}
pf.on('flip',show);
var m=location.hash.match(/^#p(\d+)$/);if(m)pf.turnToPage(Math.min(src.length-1,Math.max(0,+m[1]-1)));show();
var d=document.getElementById('lightbox'),zi=document.getElementById('lightbox-img');
document.querySelector('.book-nav').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var g=b.dataset.go;
if(g==='prev')pf.flipPrev();else if(g==='next')pf.flipNext();else if(g==='zoom'){zi.src=src[pf.getCurrentPageIndex()];d.showModal()}});
d.addEventListener('click',function(){d.close()});
document.addEventListener('keydown',function(e){if(d.open||/INPUT/.test(e.target.tagName))return;if(e.key==='ArrowLeft')pf.flipPrev();if(e.key==='ArrowRight')pf.flipNext()});
var f=document.querySelector('.book-find');if(f)f.addEventListener('submit',function(e){e.preventDefault();
var c=f.querySelector('input').value.trim().toUpperCase().replace(/^HAPE[- ]*/,''),i=(window.BOOK_CODES||{})[c];
f.classList.toggle('miss',i===undefined);if(i!==undefined){pf.turnToPage(i);show();el.scrollIntoView({behavior:'smooth',block:'start'})}})})();/* product pop-over: hover (mouse) or tap (phone) a spot → picture, name, price, status, link to that price-list row */
(function(){var pop=document.getElementById('book-pop'),I=window.BOOK_ITEMS||{},L=window.BOOK_LIST||'';if(!pop)return;
[].forEach.call(document.querySelectorAll('.hot'),function(b){var r=b.dataset.r.split(',');b.style.left=r[0]*100+'%';b.style.top=r[1]*100+'%';b.style.width=r[2]*100+'%';b.style.height=r[3]*100+'%'});
var fine=window.matchMedia('(hover:hover) and (pointer:fine)').matches,hideT;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function fill(c){var it=I[c];if(!it)return false;pop.dataset.c=c;
pop.innerHTML=(it.i?'<img src="'+esc(it.i)+'" alt="">':'')+'<div class="pop-body"><span class="pop-code">'+esc(c)+'</span><b class="pop-name">'+esc(it.n)+'</b>'
+(it.s?'<span class="pop-spec">'+esc(it.s)+'</span>':'')+(it.p?'<span class="pop-price">฿'+Number(it.p).toLocaleString('th-TH')
+' <span class="pop-st '+(it.r?'ready':'later')+'">'+(it.r?'พร้อมส่ง':'รอสินค้าเข้า')+'</span></span>':'<span class="pop-note">สั่งพิเศษ · สอบถามราคาได้</span>')
+(window.PICK?'<button type="button" class="pop-go'+(PICK.has(it.k)?' on':'')+'" data-pick="'+esc(c)+'">'+(PICK.has(it.k)?'✓ เลือกแล้ว (กดเพื่อเอาออก)':'เลือกสินค้านี้')+'</button>':'')
+'</div><button type="button" class="pop-x" aria-label="ปิด">×</button>';return true}
function place(b){pop.hidden=false;if(!fine){pop.classList.add('sheet');return}
var r=b.getBoundingClientRect(),W=window.innerWidth,H=window.innerHeight,pw=pop.offsetWidth,ph=pop.offsetHeight,x=r.right+8,y=r.top;
if(x+pw>W-8)x=r.left-pw-8;if(x<8)x=Math.max(8,Math.min(W-pw-8,r.left+r.width/2-pw/2));if(y+ph>H-8)y=H-ph-8;if(y<8)y=8;
pop.style.left=x+'px';pop.style.top=y+'px'}
function open(b){if((pop.hidden||pop.dataset.c!==b.dataset.c)&&fill(b.dataset.c))place(b)}
document.addEventListener('mouseover',function(e){if(!fine)return;var b=e.target.closest('.hot');clearTimeout(hideT);
if(b){open(b);return}if(e.target.closest('#book-pop'))return;hideT=setTimeout(function(){pop.hidden=true},250)});
document.addEventListener('click',function(e){var g=e.target.closest('[data-pick]');if(g){var c=g.dataset.pick,it=I[c],on=PICK.toggle(it.k,{code:c,sku:it.sku||'',bc:it.bc||'',name:it.n,price:it.p||0,st:it.st});
g.classList.toggle('on',on);g.textContent=on?'✓ เลือกแล้ว (กดเพื่อเอาออก)':'เลือกสินค้านี้';return}
var b=e.target.closest('.hot');if(b){open(b);return}
if(e.target.closest('.pop-x')||!e.target.closest('#book-pop'))pop.hidden=true});
window.addEventListener('scroll',function(){if(fine)pop.hidden=true},{passive:true})})();
