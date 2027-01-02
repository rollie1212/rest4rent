const phone=location.hash.slice(1)
history.replaceState(null,'',location.pathname)
if(/^\+?\d{7,15}$/.test(phone)){
 const link=document.querySelector('#dial')
 link.href='tel:'+phone
 link.querySelector('span').textContent=phone
 link.hidden=false
 document.querySelector('p').textContent='Если набор номера не открылся, нажмите «Позвонить».'
 window.addEventListener('load',()=>{
  if(document.visibilityState==='visible')location.href=link.href
 },{once:true})
}
