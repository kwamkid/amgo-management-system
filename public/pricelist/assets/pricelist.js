(function(){var d=document.getElementById('lightbox'),i=document.getElementById('lightbox-img');
document.addEventListener('click',function(e){var b=e.target.closest('.zoom');
if(b){i.src=b.dataset.full;i.alt=b.querySelector('img').alt;d.showModal();return}
if(d.open&&e.target.closest('#lightbox'))d.close()})})();
