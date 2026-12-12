document.addEventListener('DOMContentLoaded',function(){
 const loader=document.getElementById('siteLoader');
 if(loader){
  let hidden=false;
  const hide=()=>{if(hidden)return;hidden=true;loader.classList.add('is-hidden');setTimeout(()=>loader.remove(),850);};
  // Keep the intro visible until the single continuous machine-drawing animation has finished.
  setTimeout(hide,6500);
  // Safety fallback in case a browser blocks CSS animation events.
  setTimeout(hide,8000);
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