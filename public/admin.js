const $=s=>document.querySelector(s)
const login=$('#login'),workspace=$('#workspace'),dialog=$('dialog'),edit=$('#edit'),fields=$('#fields')
const message=$('#message'),out=$('output'),filter=$('#filter'),search=$('#search')
const labels={draft:'Черновик',published:'Опубликован',archived:'В архиве',new:'Новая',contacted:'В работе',closed:'Закрыта'}
const categories={1:'Квартира',2:'Кафе или бар',3:'Ресторан',4:'Бистро и dark kitchen',5:'Магазин'}
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const money=v=>Number(v).toLocaleString('ru')+' Kč'
const date=v=>new Date(v).toLocaleString('ru',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Prague'})
const options=(obj,current)=>Object.entries(obj).map(([v,n])=>`<option value="${v}" ${String(current)===v?'selected':''}>${n}</option>`).join('')
const status=p=>p.status||(p.archived?'archived':p.published?'published':'draft')
const modes={properties:['published','draft','archived'],leads:['new','contacted','closed']}
const states=key=>Object.fromEntries(modes[key].map(k=>[k,labels[k]]))
const photo=id=>'/admin/media/'+id+'.webp?thumb'
let data,tab='properties',current,photos=[],busy=false
function signedIn(ok){
 login.hidden=ok
 workspace.hidden=$('#tabs').hidden=$('#logout').hidden=!ok
 if(!ok){
  data=null;current=null;$('#rows').replaceChildren();dialog.close();fields.replaceChildren()
  login.reset();login.password.focus()
 }
}
async function request(path,payload){
 const binary=payload instanceof File
 const response=await fetch('/admin/'+path,payload?{method:'POST',headers:{'X-Patro':'1','Content-Type':binary?'application/octet-stream':'application/json'},body:binary?payload:JSON.stringify(payload)}:{})
 const result=await response.json().catch(()=>({}))
 if(response.status===401&&path!=='login'){
  signedIn(false)
  message.textContent='Войдите, чтобы продолжить.'
  throw Error(message.textContent)
 }
 if(!response.ok)throw Error(result.error||'Не удалось выполнить запрос. Повторите попытку.')
 return result
}
function changeTab(next){
 tab=next
 for(const button of document.querySelectorAll('[data-tab]'))button.setAttribute('aria-pressed',button.dataset.tab===tab)
 $('#add').hidden=tab==='leads'
 search.placeholder=tab==='leads'?'Имя, телефон или объект':'Название, район или номер'
 search.value=''
 filter.innerHTML=options({'':'Все статусы',...states(tab)},'')
 draw()
}
async function load(reset=false){
 try{
  data=await request('data')
  signedIn(true)
  if(reset)changeTab(tab);else draw()
  message.textContent=''
  if(reset&&location.hash.startsWith('#lead=')){
   const lead=data.leads.find(item=>item.id===location.hash.slice(6))
   changeTab('leads')
   history.replaceState(null,'',location.pathname)
   if(lead)openEditor(lead)
   else message.textContent='Заявка не найдена.'
  }
  return true
 }catch(e){message.textContent=e.message;return false}
}
login.onsubmit=async e=>{
 e.preventDefault()
 const button=login.querySelector('button')
 button.disabled=true
 try{
  await request('login',{password:login.password.value})
  login.reset()
  await load(true)
 }catch(e){message.textContent=e.message}
 finally{button.disabled=false}
}
$('#logout').onclick=async()=>{try{await request('logout',{});location.replace('/admin')}catch(e){message.textContent=e.message}}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
$('#refresh').onclick=()=>load()
for(const button of document.querySelectorAll('[data-tab]'))button.onclick=()=>changeTab(button.dataset.tab)
filter.onchange=search.oninput=draw
let publishing=false
async function publish(items){
 if(publishing)return
 const ids=items.map(p=>'#'+p.id).join(', ')
 if(!confirm('Опубликовать на сайте '+ids+'? Карточки станут доступны всем посетителям.'))return
 publishing=true
 workspace.inert=true
 message.textContent='Публикация…'
 try{
  await request('publish',{items:items.map(({id,revision})=>({id,revision}))})
  if(await load())message.textContent='Опубликовано на сайте: '+ids+'.'
 }catch(err){message.textContent=err.message}
 finally{publishing=false;workspace.inert=false;message.scrollIntoView({block:'nearest'})}
}
function draw(){
 if(!data)return
 const products=tab==='properties'
 const q=search.value.toLowerCase().replace(/\s/g,'')
 const rows=data[tab].filter(p=>{
  const parts=products?[p.id,p.location,...Object.values(p.title),categories[p.category]]:[p.name,p.phone,p.topic,p.property_id,p.estimate?.street]
  return (!filter.value||status(p)===filter.value)&&parts.join(' ').toLowerCase().replace(/\s/g,'').includes(q)
 })
 const drafts=products?rows.filter(p=>status(p)==='draft'):[]
 $('#batch').hidden=drafts.length<2||drafts.length>100
 $('#publishAll').textContent='Опубликовать все черновики в списке ('+drafts.length+')'
 $('#publishAll').onclick=()=>publish(drafts)
 const count=data.leads.filter(l=>l.status==='new').length
 document.querySelector('[data-tab=leads]').textContent='Заявки'+(count?' ('+count+')':'')
 $('#heading').textContent=(products?'Объекты':'Заявки')+' · '+rows.length
 $('#rows').innerHTML=rows.map((p,i)=>{
  const src=products&&(p.photos.length?photo(p.photos[0]):p.demo?'/'+p.image+'.webp':'')
  const body=products?`
   ${src?`<img loading="lazy" src="${src}" alt="">`:'<span class="placeholder">Нет фото</span>'}
   <span><b>${esc(p.title.ru||p.title.cs)}</b><small>#${p.id} · ${esc(p.location)} · ${p.area} м²</small></span>
   <span><b>${money(p.price)}</b><small>${p.rent?money(p.rent)+'/мес.':categories[p.category]}</small></span>`:
   `<span><b>${esc(p.name)}</b><small>${date(p.created_at)}</small></span><span>${esc(p.phone)}<small>${esc(p.lang.toUpperCase())}</small></span><span>${esc(p.topic)}</span>`
  const record=`<button class="record ${products?'':'lead'}" data-row="${i}">${body}<span class="${['new','published'].includes(status(p))?'active':''}">${labels[status(p)]}${p.demo?'<small>Пример</small>':''}</span><span>↗</span></button>`
  if(!products||status(p)!=='draft')return record
  return `<div class="draftRow">${record}<button class="btn quick" data-publish="${i}" aria-label="Опубликовать объект #${p.id}">Опубликовать</button></div>`
 }).join('')||'<p>'+(data[tab].length?'Ничего не найдено. Измените поиск или фильтр.':products?'Добавьте первый объект.':'Новые заявки с сайта появятся здесь.')+'</p>'
 for(const el of document.querySelectorAll('[data-publish]'))el.onclick=()=>publish([rows[el.dataset.publish]])
 for(const el of document.querySelectorAll('[data-row]'))el.onclick=()=>openEditor(rows[el.dataset.row])
}
function gallery(){
 $('#gallery').innerHTML=photos.map((id,i)=>`<div><img src="${photo(id)}" alt="Фото ${i+1}"><button type="button" data-cover="${i}" ${i?'':'disabled'}>${i?'На обложку':'Обложка'}</button><button type="button" data-remove="${i}">Убрать</button></div>`).join('')
 for(const el of fields.querySelectorAll('[data-cover]'))el.onclick=()=>{photos.unshift(...photos.splice(+el.dataset.cover,1));gallery()}
 for(const el of fields.querySelectorAll('[data-remove]'))el.onclick=()=>{photos.splice(+el.dataset.remove,1);gallery()}
}
function lock(value){
 busy=value
 $('#submit').disabled=$('#dismiss').disabled=value
 if($('#photos'))$('#photos').disabled=value
}
async function upload(e){
 const input=e.target,files=[...input.files]
 input.value=''
 if(files.length+photos.length>12){out.textContent='Можно добавить до 12 фотографий.';return}
 lock(true)
 try{
  for(const [i,file] of files.entries()){
   out.textContent='Загрузка '+(i+1)+' из '+files.length
   if(file.size>12582912)throw Error('Размер файла превышает 12 МБ.')
   const {id}=await request('photo',file)
   photos.push(id);gallery()
  }
  out.textContent='Нажмите «Сохранить», чтобы применить фото.'
 }catch(err){out.textContent=err.message}finally{lock(false)}
}
function propertyFields(p){
 photos=[...(p.photos||[])]
 const language=l=>`<label>Название · ${l.toUpperCase()}<input name="name_${l}" maxlength="160" ${l==='cs'?'required':''} value="${esc(p.title?.[l])}"></label>
 <label>Описание · ${l.toUpperCase()}<textarea rows="3" maxlength="4000" name="text_${l}">${esc(p.description?.[l])}</textarea></label>`
 fields.innerHTML=`
 <div class="pair"><label>Тип<select name="category">${options(categories,p.category||1)}</select></label>
 <label>Статус<select name="state">${options(states(tab),status(p))}</select></label></div>
 ${p.demo?'<label class="check"><input type="checkbox" name="demo" checked>Демонстрационное объявление</label>':''}
 <label>Район или адрес<input required name="location" maxlength="180" placeholder="Vinohrady · Praha 2" value="${esc(p.location)}"></label>
 <div class="pair"><label>Площадь, м²<input required type="number" step="0.01" min="0.01" max="100000" name="area" value="${p.area??''}"></label>
 <label>Цена, Kč<input required type="number" min="1" max="2147483647" name="price" value="${p.price??''}"></label>
 <label>Аренда, Kč/мес.<input type="number" name="rent" min="0" max="2147483647" value="${p.rent||''}" placeholder="0"></label></div>
 <p class="note">Если указана аренда, цена отображается как платёж за переуступку.</p>
 ${language('cs')}<p class="note">Чешское название обязательно. Для незаполненных переводов используем чешский текст.</p>
 <details><summary>Русский и английский</summary>${language('ru')}${language('en')}</details>
 <label>Фотографии<input type="file" id="photos" multiple accept="image/jpeg,image/png,image/webp"></label>
 <p class="note">До 12 фото по 12 МБ. Для публикации нужно минимум одно. Первое станет обложкой.</p>
 <div class="thumbs" id="gallery"></div>`
 gallery();$('#photos').onchange=upload
}
function leadFields(p){
 const prop=data.properties.find(obj=>obj.id===p.property_id)
 const x=p.estimate
 const rows=[['Получена',date(p.created_at)+' · Прага'],['Телефон',p.phone],['Язык',p.lang.toUpperCase()],['Запрос',p.topic]]
 if(prop)rows.push(['Объект','#'+prop.id+' · '+(prop.title.ru||prop.title.cs)])
 if(x){
  rows.push(['Адрес',x.street+', Praha '+x.district],['Квартира',x.area+' м² · '+x.rooms+' комн.'],['Состояние',['Нужен ремонт','Хорошее','После ремонта'][x.condition]],['Оценка',x.mid?money(x.mid):'Нет оценки'] )
  if(x.low&&x.high)rows.push(['Диапазон',money(x.low)+' – '+money(x.high)])
 }
 fields.innerHTML=`<dl>${rows.map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
 <a href="tel:${p.phone.replace(/[^+0-9]/g,'')}">Позвонить</a>
 <label>Статус<select name="status">${options(states(tab),p.status)}</select></label>
 <label>Заметки<textarea name="notes" rows="5" maxlength="5000" placeholder="Итог разговора и следующий шаг">${esc(p.notes)}</textarea></label>`
}
function openEditor(item={}){
 current=item
 out.textContent=''
 $('#editTitle').textContent=tab==='leads'?item.name:item.id?'Объект #'+item.id:'Новый объект'
 if(tab==='properties')propertyFields(item);else leadFields(item)
 const state=fields.querySelector('[name=state]')
 const caption=()=>{$('#submit').textContent=state&&state.value==='published'&&!item.published?'Опубликовать':'Сохранить'}
 if(state)state.onchange=caption
 caption()
 dialog.showModal();dialog.scrollTop=0
}
$('#add').onclick=()=>openEditor()
$('#dismiss').onclick=()=>dialog.close()
dialog.oncancel=e=>{if(busy)e.preventDefault()}
edit.onsubmit=async e=>{
 e.preventDefault()
 if(busy)return
 const f=Object.fromEntries(new FormData(edit))
 const payload={id:current.id,revision:current.revision}
 const products=tab==='properties'
 if(products){
  const translations=key=>Object.fromEntries(['cs','ru','en'].map(l=>[l,f[key+'_'+l]]))
  Object.assign(payload,{title:translations('name'),description:translations('text'),category:f.category,location:f.location,price:f.price,rent:f.rent,area:f.area,state:f.state,demo:f.demo==='on',photos})
 }else Object.assign(payload,{notes:f.notes,status:f.status})
 lock(true);out.textContent='Сохранение…'
 try{
  const result=await request(products?'property':'lead',payload)
  dialog.close()
  if(await load())message.textContent=products?'Объект #'+result.id+' сохранён.':'Заявка обновлена.'
 }catch(err){out.textContent=err.message}finally{lock(false)}
}
load(true)
