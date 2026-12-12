document.addEventListener('DOMContentLoaded',function(){
 const loader=document.getElementById('siteLoader');
 if(loader){
  let hidden=false;
  const hide=()=>{if(hidden)return;hidden=true;loader.classList.add('is-hidden');setTimeout(()=>loader.remove(),850);};
  const minTime=new Promise(resolve=>setTimeout(resolve,2100));
  Promise.all([minTime,document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()]).then(hide);
  window.addEventListener('load',()=>setTimeout(hide,250));
  setTimeout(hide,4800);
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