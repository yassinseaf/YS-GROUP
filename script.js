document.getElementById('searchForm').addEventListener('submit',function(e){
 e.preventDefault();
 const q=document.getElementById('searchInput').value.trim();
 if(q) location.href='products.html?q='+encodeURIComponent(q);
});
try{
 const cart=JSON.parse(localStorage.getItem('ys-cart')||'{}');
 document.getElementById('cartN').textContent=Object.values(cart).reduce((a,b)=>a+Number(b||0),0);
}catch(e){}
