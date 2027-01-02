const languages={cs:'Чешский',ru:'Русский',en:'Английский'}
const line=value=>value.replace(/[\s\u202a-\u202e\u2066-\u2069]+/gu,' ').trim()

export async function notifyLead(lead,env=process.env,send=fetch){
 const token=env.TELEGRAM_BOT_TOKEN?.trim()
 const chat=env.TELEGRAM_CHAT_ID?.trim()
 if(!token&&!chat)return
 try{
  if(!/^\d+:[\w-]+$/.test(token)||!/^-?\d+$/.test(chat))throw Error()
  const url=new URL('/admin#lead='+lead.id,env.SITE_URL)
  if(url.protocol!=='https:')throw Error()
  const text=[
   '🔔 Новая заявка · rest4rent',
   lead.propertyId?'Объект №'+lead.propertyId:lead.estimate?'Оценка квартиры':'Консультация',
   'Язык · '+languages[lead.lang],
   new Date(lead.date).toLocaleString('ru-RU',{timeZone:'Europe/Prague',dateStyle:'short',timeStyle:'short'})+' · Прага'
  ]
  const buttons=[{text:'Открыть заявку в CRM',url:url.href}]
  if(env.TELEGRAM_INCLUDE_CONTACTS==='true'){
   const phone=lead.phone.replace(/[ ()-]/g,'')
   text.push('',line(lead.name),phone,line(lead.topic))
   // The fragment stays on the device and is never sent in HTTP requests.
   if(/^\+?\d{7,15}$/.test(phone))buttons.push({text:'Позвонить',url:new URL('/call#'+phone,url).href})
  }
  const response=await send('https://api.telegram.org/bot'+token+'/sendMessage',{
   method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(5000),
   body:JSON.stringify({chat_id:chat,text:text.join('\n'),protect_content:true,
    link_preview_options:{is_disabled:true},
    reply_markup:{inline_keyboard:[buttons]}})
  })
  if(response.ok&&(await response.json()).ok)return true
  console.warn('Telegram notification failed, HTTP',response.status)
 }catch{
  console.warn('Telegram notification failed. Check configuration and network.')
 }
 return false
}
