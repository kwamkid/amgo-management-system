(function(){var d=document.getElementById('lightbox'),i=document.getElementById('lightbox-img');
document.addEventListener('click',function(e){var b=e.target.closest('.zoom');
if(b){i.src=b.dataset.full;i.alt=b.querySelector('img').alt;d.showModal();return}
if(d.open&&e.target.closest('#lightbox'))d.close()})})();
(function(){var t=[].slice.call(document.querySelectorAll('.bar a.tab'));if(!t.length)return;
function id(a){return a.getAttribute('href').slice(1)}
function show(x){t.forEach(function(a){var on=id(a)===x;a.setAttribute('aria-selected',on);document.getElementById(id(a)).classList.toggle('off',!on)})}
t.forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();show(id(a));history.replaceState(null,'','#'+id(a))})});
var h=location.hash.slice(1);show(t.some(function(a){return id(a)===h})?h:id(t[0]))})();
