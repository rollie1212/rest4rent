import {assignSlugs} from './store.mjs'
import {randomBytes,randomUUID,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {readFile} from 'node:fs/promises'
import sharp from 'sharp'
import {pool} from './store.mjs'

const derive=promisify(scrypt)
const sessions=new Map(), attempts=new Map()
const lifetime=8*3600
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
const invalid=(message='Проверьте заполненные поля.',status=400)=>{throw Object.assign(new Error(message),{status})}
const str=(v,max,required=false)=>{
 if(typeof v!=='string'||v.length>max||v.includes('\0')||(required&&!v.trim()))invalid()
 return v.trim()
}
async function body(req,limit){
 const chunks=[]
 let size=0
 for await(const chunk of req){
  size+=chunk.length
  if(size>limit)invalid('Файл слишком большой.',413)
  chunks.push(chunk)
 }
 return Buffer.concat(chunks)
}
async function authenticate(req,password){
 const [salt,hash]=(process.env.ADMIN_HASH||'').split(':')
 if(!salt||!hash||!/^[a-f0-9]{64}$/.test(hash))invalid('Вход ещё не настроен.',503)
 const now=Date.now()
 for(const [key,v] of attempts)if(v.until<=now)attempts.delete(key)
 const ip=req.headers['x-real-ip']||req.socket.remoteAddress
 const entry=attempts.get(ip)||{until:now+60000,count:0}
 if(entry.count>=8||attempts.size>500)invalid('Слишком много попыток. Попробуйте через минуту.',429)
 attempts.set(ip,entry);entry.count++
 if(typeof password!=='string'||password.length>256||!timingSafeEqual(await derive(password,salt,32),Buffer.from(hash,'hex')))
  invalid('Неверный пароль. Проверьте раскладку и повторите.',401)
 attempts.delete(ip)
 const token=randomBytes(32).toString('hex')
 sessions.set(token,now+lifetime*1000)
 return token
}
async function saveProperty(data){
 const category=Number(data.category),area=Number(data.area),price=Number(data.price),rent=Number(data.rent||0)
 if(![1,2,3,4,5].includes(category)||!(area>0&&area<=100000)||!Number.isInteger(price)||price<1||price>2147483647||!Number.isInteger(rent)||rent<0||rent>2147483647)invalid()
 const title={},description={}
 for(const lang of ['cs','ru','en']){
  const name=str(data.title?.[lang]??'',160,lang==='cs'), text=str(data.description?.[lang]??'',4000)
  if(name)title[lang]=name
  if(text)description[lang]=text
 }
 const location=str(data.location,180,true)
 const photos=data.photos
 if(!Array.isArray(photos)||photos.length>12||new Set(photos).size!==photos.length||photos.some(id=>typeof id!=='string'||!uuid.test(id)))invalid()
 if(!['draft','published','archived'].includes(data.state))invalid()
 const client=await pool.connect()
 try{
  await client.query('BEGIN')
  let previous
  if(data.id){
   if(!Number.isSafeInteger(data.id))invalid()
   previous=(await client.query('SELECT * FROM properties WHERE id=$1 FOR UPDATE',[data.id])).rows[0]
   if(!previous||previous.revision!==data.revision)invalid('Объект изменён. Обновите список и откройте его заново.',409)
  }
  if(photos.length){
   const valid=await client.query('SELECT id FROM property_photos WHERE id=ANY($1::uuid[]) AND (property_id IS NULL OR property_id=$2) FOR UPDATE',[photos,data.id||null])
   if(valid.rowCount!==photos.length)invalid('Добавьте фотографии заново.')
  }
  const demo=!!previous?.demo&&data.demo===true
  if(data.state==='published'&&!photos.length&&!demo)invalid('Добавьте хотя бы одно фото перед публикацией.')
  const args=[category,title,description,location,area,price,rent,photos,data.state==='published',data.state==='archived',demo]
  const row=previous?
   await client.query('UPDATE properties SET updated_at=now(),category=$1,title=$2,description=$3,location=$4,area=$5,price=$6,rent=$7,photos=$8,published=$9,archived=$10,demo=$11,revision=revision+1 WHERE id=$12 RETURNING id',[...args,data.id]):
   await client.query('INSERT INTO properties(category,title,description,location,area,price,rent,photos,published,archived,demo,image) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,0) RETURNING id',args)
  const id=row.rows[0].id
  await assignSlugs(client)
  await client.query('UPDATE property_photos SET property_id=$1 WHERE id=ANY($2::uuid[])',[id,photos])
  await client.query('DELETE FROM property_photos WHERE property_id=$1 AND NOT(id=ANY($2::uuid[]))',[id,photos])
  await client.query('COMMIT')
  return {id}
 }catch(e){await client.query('ROLLBACK');throw e}
 finally{client.release()}
}
// Publish the reviewed revisions atomically, without rewriting content or photos.
async function publish(items){
 if(!Array.isArray(items)||!items.length||items.length>100||
    items.some(p=>!Number.isSafeInteger(p?.id)||!Number.isSafeInteger(p.revision))||
    new Set(items.map(p=>p.id)).size!==items.length)invalid()
 const client=await pool.connect()
 try{
  await client.query('BEGIN')
  const ids=items.map(p=>p.id)
  const {rows}=await client.query('SELECT id,revision,published,archived,photos,demo FROM properties WHERE id=ANY($1::int[]) ORDER BY id FOR UPDATE',[ids])
  if(rows.length!==items.length||rows.some(p=>p.published||p.archived||items.find(i=>i.id===p.id).revision!==p.revision))
   invalid('Список изменился. Нажмите «Обновить» и проверьте черновики.',409)
  const missing=rows.filter(p=>!p.demo&&!p.photos.length)
  if(missing.length)invalid('Сначала добавьте фотографии в объекты '+missing.map(p=>'#'+p.id).join(', ')+'.')
  await client.query('UPDATE properties SET updated_at=now(),published=true,revision=revision+1 WHERE id=ANY($1::int[])',[ids])
  await assignSlugs(client)
  await client.query('COMMIT')
  return {ids}
 }catch(e){await client.query('ROLLBACK');throw e}
 finally{client.release()}
}
async function upload(req){
 const bytes=await body(req,12*1024*1024)
 let photo,thumb
 try{
  const image=sharp(bytes,{limitInputPixels:50000000})
  const meta=await image.metadata()
  if(!['jpeg','png','webp'].includes(meta.format)||meta.pages>1)throw Error()
  photo=await image.rotate().resize(1920,1600,{fit:'inside',withoutEnlargement:true}).webp({quality:84}).toBuffer()
  thumb=await sharp(photo).resize(800,650,{fit:'inside',withoutEnlargement:true}).webp({quality:80}).toBuffer()
 }catch{invalid('Выберите JPG, PNG или WebP до 50 Мп.')}
 const id=randomUUID()
 await pool.query('INSERT INTO property_photos(id,photo,thumb) VALUES($1,$2,$3)',[id,photo,thumb])
 return {id}
}
export async function admin(req,res,url,base,send){
 const path=url.pathname
 const json=(data,status=200)=>send('application/json',JSON.stringify(data),status)
 res.setHeader('X-Robots-Tag','noindex, nofollow')
 const now=Date.now()
 for(const [key,until] of sessions)if(until<=now)sessions.delete(key)
 const token=req.headers.cookie?.match(/(?:^|;\s*)patro=([0-9a-f]{64})(?:;|$)/)?.[1]
 const logged=sessions.has(token)
 const cookie=value=>res.setHeader('Set-Cookie','patro='+value+'; Path=/admin; HttpOnly; SameSite=Strict; Max-Age='+(value?lifetime:0)+(base.startsWith('https:')?'; Secure':''))
 try{
  if(req.method==='GET'){
   if(path==='/admin'||path==='/admin/')return send('text/html',await readFile('admin.html'))
   const photo=path.match(/^\/(admin\/)?media\/([0-9a-f-]+)\.webp$/)
   if(photo&&uuid.test(photo[2])&&pool){
    const column=url.searchParams.has('thumb')?'thumb':'photo'
    const {rows}=await pool.query('SELECT f.'+column+' AS bytes FROM property_photos f LEFT JOIN properties p ON p.id=f.property_id WHERE f.id=$1 AND (p.published OR $2)',[photo[2],!!photo[1]&&logged])
    if(rows.length)return send('image/webp',rows[0].bytes)
    return send('text/plain','',404)
   }
   if(!logged)return json({},401)
   if(path==='/admin/data'){
    const properties=(await pool.query('SELECT * FROM properties ORDER BY created_at DESC,id')).rows
    const leads=(await pool.query('SELECT id,created_at,name,phone,lang,topic,property_id,estimate,status,notes,revision FROM leads ORDER BY created_at DESC')).rows
    return json({properties,leads})
   }
   return json({},404)
  }
  if(req.method!=='POST'||req.headers.origin!==new URL(base).origin||req.headers['x-patro']!=='1')return json({},403)
  if(!pool)invalid('Нет подключения к базе.',503)
  if(path!=='/admin/login'&&!logged)return json({},401)
  if(path==='/admin/logout'){sessions.delete(token);cookie('');return json({})}
  if(path==='/admin/photo')return json(await upload(req))
  if(req.headers['content-type']!=='application/json')return json({},415)
  const data=JSON.parse((await body(req,80000)).toString())
  if(path==='/admin/login'){
   const session=await authenticate(req,data.password)
   sessions.delete(token);cookie(session);return json({})
  }
  if(path==='/admin/publish')return json(await publish(data.items))
  if(path==='/admin/property')return json(await saveProperty(data))
  if(path==='/admin/lead'){
   if(!uuid.test(data.id)||!['new','contacted','closed'].includes(data.status))invalid()
   const result=await pool.query('UPDATE leads SET status=$1,notes=$2,revision=revision+1 WHERE id=$3 AND revision=$4',[data.status,str(data.notes,5000),data.id,data.revision])
   if(!result.rowCount)invalid('Заявка изменена. Обновите список и повторите.',409)
   return json({})
  }
  return json({},404)
 }catch(e){
  if(e.status)return json({error:e.message},e.status)
  console.error('Admin request failed',e.code||e.name)
  return json({error:'Не удалось обработать запрос. Повторите попытку.'},500)
 }
}
