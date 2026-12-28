import {labelsFor} from '/ui.js'
const lang=document.documentElement.lang,t=labelsFor(lang),prefix=lang==='cs'?'':'/'+lang
document.querySelectorAll('.langs a').forEach(a=>a.addEventListener('click',()=>{a.hash=location.hash}))
const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s)
const live=document.body.dataset.db==='true'
const modal=$('dialog'),panel=$('#panel')
let slide=0,state={},topic=''
function show(html){
 panel.innerHTML=html
 const heading=panel.querySelector('h2,strong')
 if(heading){heading.id='dialogTitle';modal.setAttribute('aria-labelledby',heading.id)}
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
}
const closeMenu=()=>{$('nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('nav.open')){closeMenu();$('#menu').focus()}})
document.addEventListener('click',e=>{if(!e.target.closest('header'))closeMenu()})
$('#close').onclick=()=>modal.close()
$('#menu').onclick=e=>e.currentTarget.setAttribute('aria-expanded',document.querySelector('nav').classList.toggle('open'))
$('nav').onclick=closeMenu
all('[data-slide]').forEach(b=>b.onclick=()=>{
 slide=(slide+Number(b.dataset.slide)+4)%4
 const place=['Vinohrady, Praha 2','Staré Město, Praha 1','Karlín, Praha 8','Žižkov, Praha 3'][slide]
 $('.index').textContent='0'+(slide+1)+' / 04'
 $('#scene').src='/'+[4,0,2,3][slide]+'.webp'
 $('#scene').alt=$('#place').textContent=place
})
all('[data-filter]').forEach(b=>b.onclick=()=>{
 all('[data-filter]').forEach(t=>t.setAttribute('aria-pressed',t===b))
 all('.lot').forEach(l=>l.hidden=b.dataset.filter!=='0'&&l.dataset.type!==b.dataset.filter)
 $('#empty').hidden=!!$('.lot:not([hidden])')
})
all('.lot').forEach(l=>l.onclick=()=>{
 state={propertyId:Number(l.dataset.id)};topic=l.querySelector('strong').textContent
 show(l.innerHTML+'<p>'+l.querySelector('template').innerHTML+`</p><button class="btn" id="ask">${l.dataset.demo==='true'?t.similar:t.detailsRequest}</button>`)
 const photos=l.dataset.photos?.split(',').filter(Boolean)||[]
 if(photos.length){
  const pic=panel.querySelector('.pic img')
  let index=0
  function selectPhoto(next){
   index=next
   pic.src='/media/'+photos[index]+'.webp'
   pic.alt=topic+' · '+(index+1)
   panel.querySelectorAll('[data-gallery]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)))
  }
  if(photos.length>1){
   const gallery=document.createElement('div')
   gallery.className='gallery'
   photos.forEach((id,i)=>{
    const button=document.createElement('button')
    button.type='button';button.dataset.gallery=i
    button.setAttribute('aria-label',topic+' · '+(i+1))
    button.innerHTML='<img loading="lazy" alt="" src="/media/'+id+'.webp?thumb">'
    button.onclick=()=>selectPhoto(i)
    gallery.append(button)
   })
   pic.closest('.pic').after(gallery)
  }
  selectPhoto(0)
 }
 $('#ask').onclick=contact
})
const values=f=>Object.fromEntries(new FormData(f))
function bind(handler){
 const f=panel.querySelector('form')
 for(const field of f.elements)if(field.name in state)field.value=state[field.name]
 f.onsubmit=async e=>{
 e.preventDefault()
 if(f.getAttribute('aria-busy')==='true')return
 f.setAttribute('aria-busy','true')
 Object.assign(state,values(f))
 const btn=f.querySelector('.btn'),label=btn.textContent
 btn.disabled=true;btn.textContent=handler===result?t.searching:t.wait
 const back=f.querySelector('#back');if(back)back.disabled=true
 try{await handler()}catch(error){const out=f.querySelector('output');if(out)out.textContent=error.message==='429'?t.retry:t.failed}
 finally{f.removeAttribute('aria-busy');if(back)back.disabled=false;btn.disabled=false;btn.textContent=label}
 }
}
async function post(path){
 const r=await fetch(prefix+'/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...state,topic})})
 if(!r.ok)throw Error(String(r.status))
 return r.json()
}
function locationStep(){
 show(`<small>${t.step1}</small><h2>${t.where}</h2><form><label>${t.borough}<select required name="district"><option value="">${t.choose}</option>${$('#districts').innerHTML}</select></label><label>${t.street}<input required name="street" minlength="2" maxlength="90" placeholder="${t.exampleStreet}"></label><label>${t.inside}<input required type="number" step="0.1" min="15" max="300" name="area"></label><button class="btn">${t.forward}</button></form>`)
 bind(details)
}
function details(){
 show(`<small>${t.step2}</small><h2>${t.details}</h2><form><label>${t.rooms}<select name="rooms"><option>1</option><option selected>2</option><option>3</option><option>4+</option></select></label><label>${t.condition}<select name="condition"><option value="0">${t.poor}</option><option selected value="1">${t.good}</option><option value="2">${t.new}</option></select></label><p class="note">${t.privacy}</p><output role="alert"></output><button class="btn">${t.calculate}</button><button type="button" id="back">${t.back}</button></form>`)
 $('#back').onclick=()=>{Object.assign(state,values($('dialog form')));locationStep()}
 bind(result)
}
async function result(){
 const s=state
 delete s.reportId
 const r=await post('estimate')
 if(!modal.open||state!==s)return
 state.reportId=r.reportId
 const money=n=>n.toLocaleString(lang)+' Kč'
 const price=r.mid?`<strong class="mid">${money(r.mid)}</strong><div>${money(r.low)} – ${money(r.high)}</div>`:''
 show(`<small>Praha ${r.district} · ${r.area.toLocaleString(lang)} m²</small>
 <h2>${r.mid?t.result:t.compare}</h2>${price}
 <p class="status">${t[r.status]}</p><div id="ai"></div>
 ${r.mid?`<p class="note">${t.method}</p>`:''}
 ${r.mid&&r.items.filter(d=>!d.proxy).length<3?`<p class="note">${t.weak}</p>`:''}
 <div id="comps"></div>
 <p class="note">${t.criteria}</p>
 <p class="note">RealityMIX · ${new Date(r.checked).toLocaleDateString(lang)}<br>Photon · <a target="_blank" rel="noopener noreferrer" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></p>
 <p>${t.agent}</p><button id="sell" class="btn">${t.sell}</button><button id="edit">${t.edit}</button>`)
 if(r.summary)$('#ai').textContent=r.summary
 for(const item of r.items){
  const link=document.createElement('a')
  link.href=item.url
  link.target='_blank'
  link.rel='noopener noreferrer'
  const title=document.createElement('b')
  title.textContent=item.address
  const detail=document.createElement('div')
  detail.textContent=[item.layout,item.area+' m²','≈ '+item.distance.toLocaleString(lang)+' km',money(item.price)].join(' · ')
  const note=document.createElement('div')
  note.textContent=money(item.unit)+'/m² · '+(item.proxy?t.building:t.unitCondition)+' — '+[t.poor,t.good,t.new][item.condition]
  link.append(title,detail,note)
  $('#comps').append(link)
 }
 $('#sell').onclick=contact
 $('#edit').onclick=locationStep
}
function contact(){
 show(`<small>${t.brand}</small><h2>${t.callback}</h2><form><label>${t.name}<input autocomplete="name" name="name" maxlength="80" required pattern=".*\\S.*"></label><label>${t.phone}<input type="tel" autocomplete="tel" name="phone" required placeholder="+420 123 456 789" pattern="[+]?[0-9 ]{7,24}"></label><label class="check"><input type="checkbox" name="consent" required>${t.consent}</label>${live?'':`<p class="note">${t.notice}</p>`}<output role="alert"></output><button class="btn">${t.submit}</button></form>`)
 const phone=panel.querySelector('[name=phone]')
 const validate=()=>{const count=phone.value.replace(/\D/g,'').length;phone.setCustomValidity(count>=7&&count<=15?'':t.invalidPhone)}
 phone.oninput=validate
 state.id??=crypto.randomUUID()
 bind(async()=>{
  const s=state
  await post('lead')
  if(!modal.open||state!==s)return
  show(`<h2>${live?t.sent:t.saved}</h2><p>${live?t.thanks:t.offline}</p><strong id="number"></strong><button class="btn" id="done">${t.done}</button>`)
  if(live)$('#number').textContent=s.phone
  $('#done').onclick=()=>modal.close()
 })
 phone.form.addEventListener('submit',e=>{validate();if(!phone.reportValidity()){e.preventDefault();e.stopImmediatePropagation()}},true)
}
all('[data-contact]').forEach(b=>b.onclick=()=>{state={};topic=t.consult;contact()})
all('[data-value]').forEach(b=>b.onclick=()=>{state={};topic=t.selling;locationStep()})
