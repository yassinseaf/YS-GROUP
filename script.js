document.addEventListener('DOMContentLoaded',function(){
 const loader=document.getElementById('siteLoader');
 if(loader){
  let hidden=false;
  const root=document.documentElement;
  root.classList.add('is-loading');

  // Block scrolling and keyboard navigation until the intro is complete.
  const blockScrollKeys=e=>{
   if(['Tab',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End'].includes(e.key)){
    e.preventDefault();
    e.stopPropagation();
   }
  };
  const blockTouch=e=>e.preventDefault();
  window.addEventListener('keydown',blockScrollKeys,true);
  window.addEventListener('wheel',blockTouch,{passive:false,capture:true});
  window.addEventListener('touchmove',blockTouch,{passive:false,capture:true});

  const hide=()=>{
   if(hidden)return;
   hidden=true;
   root.classList.remove('is-loading');
   window.removeEventListener('keydown',blockScrollKeys,true);
   window.removeEventListener('wheel',blockTouch,true);
   window.removeEventListener('touchmove',blockTouch,true);
   loader.classList.add('is-hidden');
   setTimeout(()=>loader.remove(),850);
  };

  // Hide only after the machine drawing has completed; keep a fallback for blocked animations.
  setTimeout(hide,7500);
  setTimeout(hide,9000);
 }
 const searchForm=document.getElementById('searchForm');
 if(searchForm)searchForm.addEventListener('submit',function(e){
  e.preventDefault();
  const q=document.getElementById('searchInput').value.trim();
  if(q)location.href='products.html?q='+encodeURIComponent(q);
 });
 try{
  const cart=JSON.parse(localStorage.getItem('ys-cart')||'{}');
  const count=document.getElementById('cartN');
  if(count)count.textContent=Object.values(cart).reduce((a,b)=>a+Number(b||0),0);
 }catch(e){}
});