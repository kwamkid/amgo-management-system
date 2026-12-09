(function(){var d=document.getElementById('lightbox'),i=document.getElementById('lightbox-img');
document.addEventListener('click',function(e){var b=e.target.closest('.zoom');
if(b){i.src=b.dataset.full;i.alt=b.querySelector('img').alt;d.showModal();return}
if(d.open&&e.target.closest('#lightbox'))d.close()})})();
/* brand tabs + sub-tabs: one section shown; #<section id> (or an alias) opens it with its brand + sub-tab selected */
(function(){var A=Array.prototype,t=A.slice.call(document.querySelectorAll('.bar a.tab'));if(!t.length)return;
var st=A.slice.call(document.querySelectorAll('.subtabs a.subtab')),navs=A.slice.call(document.querySelectorAll('nav.subtabs')),secs=A.slice.call(document.querySelectorAll('main section[id]'));
function id(a){return a.getAttribute('href').slice(1)}
function has(el,x){return(' '+(el.dataset.secs||'')+' ').indexOf(' '+x+' ')>=0}
function show(x){secs.forEach(function(s){s.classList.toggle('off',s.id!==x)});t.forEach(function(a){a.setAttribute('aria-selected',has(a,x))});
navs.forEach(function(n){n.classList.toggle('off',!has(n,x))});st.forEach(function(a){a.setAttribute('aria-selected',id(a)===x)})}
function go(x){show(x);history.replaceState(null,'','#'+x)}
t.concat(st).forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();go(id(a))})});
function find(h){if(!h)return null;var all=t.concat(st);for(var i=0;i<all.length;i++){var a=all[i];if((' '+(a.dataset.alias||'')+' ').indexOf(' '+h+' ')>=0)return id(a)}
return secs.some(function(s){return s.id===h})?h:null}
function open(){var h=decodeURIComponent(location.hash.slice(1)),m=h.match(/^item-(.+)$/),r=m&&document.querySelector('tr[data-code="'+m[1].replace(/"/g,'')+'"]');
if(r){show(r.closest('section[id]').id);setTimeout(function(){r.scrollIntoView({block:'center'});r.classList.add('flash')},60);return}
show(find(h)||id(t[0]))}
open();window.addEventListener('hashchange',open)})();
/* filters (category · status) + sort (code · price) per section — owner 2026-12-06 */
(function(){var A=Array.prototype;
function rows(sec){return A.slice.call(sec.querySelectorAll('tbody tr'))}
function apply(sec){var c=sec.dataset.cat||'',s=sec.dataset.st||'',n=0,ps=+sec.dataset.psize||0,pg=+sec.dataset.pg||1;var on_=rows(sec).filter(function(r){var on=(!c||r.dataset.cat===c)&&(!s||r.dataset.st===s);r.classList.toggle('off',!on);if(on){++n;A.forEach.call(r.querySelectorAll('.nov'),function(x){x.textContent=n})}return on});var o=sec.querySelector('.shown .n');if(o)o.textContent=n;
/* pagination (owner 2026-12-09): list "page_size" → only that many rows at a time */
var pgr=sec.querySelector('.pager');if(!ps||!pgr)return;var np=Math.max(1,Math.ceil(n/ps));if(pg>np)pg=np;sec.dataset.pg=pg;on_.forEach(function(r,k){r.classList.toggle('pg-off',Math.floor(k/ps)+1!==pg)});
pgr.innerHTML=np<2?'':Array.apply(null,Array(np)).map(function(_,k){return '<button type="button" data-pg="'+(k+1)+'"'+(k+1===pg?' aria-current="page"':'')+'>'+(k+1)+'</button>'}).join('')}
function sortBy(sec,k,dir){var tb=sec.querySelector('tbody'),rs=rows(sec);rs.sort(function(a,b){if(!k)return a.dataset.i-b.dataset.i;var x=a.dataset[k],y=b.dataset[k];var r=k==='price'?(+x||0)-(+y||0):x.localeCompare(y,'th',{numeric:true});return dir==='desc'?-r:r||a.dataset.i-b.dataset.i});rs.forEach(function(r){tb.appendChild(r)});
A.forEach.call(sec.querySelectorAll('th[data-sort]'),function(th){th.setAttribute('aria-sort',th.dataset.sort===k?(dir==='desc'?'descending':'ascending'):'none')});apply(sec)}
A.forEach.call(document.querySelectorAll('section[data-psize]'),apply);
document.addEventListener('click',function(e){var pb=e.target.closest('.pager button');if(pb){var ps_=pb.closest('section');ps_.dataset.pg=pb.dataset.pg;apply(ps_);ps_.querySelector('table').scrollIntoView({block:'start',behavior:'smooth'});return}
var th=e.target.closest('th[data-sort]');if(th){var sec=th.closest('section'),cur=th.getAttribute('aria-sort'),dir=cur==='none'||!cur?'asc':cur==='ascending'?'desc':'';sortBy(sec,dir?th.dataset.sort:'',dir);return}
var b=e.target.closest('.cats button');if(b){var m=b.closest('details'),sec=m.closest('section'),k=m.dataset.key;A.forEach.call(b.parentNode.querySelectorAll('button'),function(x){x.setAttribute('aria-pressed',x===b)});
m.querySelector('.cur').textContent=b.dataset.label;m.open=false;sec.dataset.pg=1;if(k==='sort'){var v=b.dataset.val.split(':');sortBy(sec,v[0],v[1])}else{sec.dataset[k]=b.dataset.val;apply(sec)}return}
A.forEach.call(document.querySelectorAll('details.catmenu[open]'),function(m){if(!m.contains(e.target))m.open=false})})})();
/* view switch ตาราง | รูป, remembered per browser */
(function(){var w=document.querySelector('main.wrap'),bs=document.querySelectorAll('.views button');if(!bs.length)return;
function set(v){w.classList.toggle('view-grid',v==='grid');Array.prototype.forEach.call(bs,function(b){b.setAttribute('aria-pressed',b.dataset.view===v)});try{localStorage.setItem('pricelist:view',v)}catch(_){}}
Array.prototype.forEach.call(bs,function(b){b.addEventListener('click',function(){set(b.dataset.view)})});
var v='table';try{v=localStorage.getItem('pricelist:view')||'table'}catch(_){}set(v)})();
/* pick items: tap a row to select (same item in two tabs = one pick), remembered per page; copy as text or download CSV */
(function(){var bar=document.querySelector('.pickbar');if(!bar)return;var A=Array.prototype,K='pick:'+(bar.dataset.list?new URL(bar.dataset.list,location.href).pathname:location.pathname),P={};/* data-list = the price list this page picks into (catalogue) */
try{P=JSON.parse(localStorage.getItem(K)||'{}')}catch(_){}
function all(){return A.slice.call(document.querySelectorAll('tbody tr[data-key]'))}
function info(r){return{code:r.dataset.code,sku:r.dataset.sku,bc:r.dataset.bc,name:r.dataset.name,price:+r.dataset.price||0,st:r.dataset.stl}}
function paint(){all().forEach(function(r){r.classList.toggle('sel',!!P[r.dataset.key])});A.forEach.call(document.querySelectorAll('.hot[data-k]'),function(h){h.classList.toggle('sel',!!P[h.dataset.k])});var ks=Object.keys(P);
bar.classList.toggle('on',ks.length>0);bar.querySelector('.sum').textContent='สนใจ '+ks.length+' รายการ';localStorage.setItem(K,JSON.stringify(P))}
document.addEventListener('click',function(e){var r=e.target.closest('tbody tr[data-key]');if(!r||e.target.closest('.zoom,a,button,details'))return;
var k=r.dataset.key;if(P[k])delete P[k];else P[k]=info(r);paint()});
function list(){return Object.keys(P).map(function(k){return P[k]})}
window.PICK={has:function(k){return!!P[k]},toggle:function(k,x){if(P[k])delete P[k];else P[k]=x;paint();return!!P[k]}};
function flash(b,t){var o=b.textContent;b.textContent=t;setTimeout(function(){b.textContent=o},1600)}
bar.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var L=list(),title=document.querySelector('h1').textContent;
if(b.dataset.act==='clear'){P={};paint();return}
if(b.dataset.act==='copy'){var txt='สินค้าที่สนใจ ('+L.length+' รายการ) — '+title+'\n'+L.map(function(x,i){return 'ข้อ '+(i+1)+') '+x.code+' · '+x.name+' · '+(x.price?'฿'+x.price.toLocaleString('en-US'):'สอบถามราคา')+' · '+x.st}).join('\n')+'\n'+location.href.split('#')[0];
navigator.clipboard.writeText(txt).then(function(){flash(b,'คัดลอกแล้ว ✓')},function(){window.prompt('คัดลอกข้อความนี้',txt)});return}
if(b.dataset.act==='csv'){var q=function(v){v=String(v==null?'':v);return '"'+v.replace(/"/g,'""')+'"'};
var rows=[['#','รหัสสินค้า','SKU','Barcode','ชื่อสินค้า','ราคาขายปลีก (บาท รวม VAT)','สถานะ']].concat(L.map(function(x,i){return[i+1,x.code,x.sku,x.bc,x.name,x.price,x.st]}));
var tx=function(v){return v?'="'+String(v).replace(/"/g,'')+'"':''};/* codes / barcodes stay text in Excel (no 6.94E+12) */
var blob=new Blob(['\ufeff'+rows.map(function(r,ri){return r.map(function(v,ci){return ri&&ci>=1&&ci<=3?tx(v):q(v)}).join(',')}).join('\r\n')],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');
a.href=URL.createObjectURL(blob);a.download='สินค้าที่สนใจ-'+new Date().toISOString().slice(0,10)+'.csv';document.body.appendChild(a);a.click();a.remove()}});
paint()})();
