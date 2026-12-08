(function(){var el=document.getElementById('book');if(!el||!window.St)return;
var w=+el.dataset.w,h=+el.dataset.h,pages=el.querySelectorAll('.book-page'),src=[].map.call(pages,function(p){return p.querySelector('img').src});
var mh=Math.max(420,window.innerHeight-200);
var pf=new St.PageFlip(el,{width:w,height:h,size:'stretch',minWidth:260,maxWidth:Math.round(mh*w/h),minHeight:360,maxHeight:mh,
showCover:true,usePortrait:true,mobileScrollSupport:true,maxShadowOpacity:0.35,flippingTime:700});
pf.loadFromHTML(pages);
var at=document.getElementById('book-at'),seen={};
function near(i){for(var k=i-2;k<=i+5;k++)if(k>=0&&k<src.length&&!seen[k]){seen[k]=1;new Image().src=src[k]}}
function show(){var i=pf.getCurrentPageIndex();at.textContent=i+1;near(i);try{history.replaceState(null,'','#p'+(i+1))}catch(e){}}
pf.on('flip',show);
var m=location.hash.match(/^#p(\d+)$/);if(m)pf.turnToPage(Math.min(src.length-1,Math.max(0,+m[1]-1)));show();
var d=document.getElementById('lightbox'),zi=document.getElementById('lightbox-img');
document.querySelector('.book-nav').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var g=b.dataset.go;
if(g==='prev')pf.flipPrev();else if(g==='next')pf.flipNext();else if(g==='zoom'){zi.src=src[pf.getCurrentPageIndex()];d.showModal()}});
d.addEventListener('click',function(){d.close()});
document.addEventListener('keydown',function(e){if(d.open||/INPUT/.test(e.target.tagName))return;if(e.key==='ArrowLeft')pf.flipPrev();if(e.key==='ArrowRight')pf.flipNext()});
var f=document.querySelector('.book-find');if(f)f.addEventListener('submit',function(e){e.preventDefault();
var c=f.querySelector('input').value.trim().toUpperCase().replace(/^HAPE[- ]*/,''),i=(window.BOOK_CODES||{})[c];
f.classList.toggle('miss',i===undefined);if(i!==undefined){pf.turnToPage(i);show();el.scrollIntoView({behavior:'smooth',block:'start'})}})})();
