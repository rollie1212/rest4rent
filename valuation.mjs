import {readFile} from 'node:fs/promises'
import {parseEnv} from 'node:util'
async function apiKey(){
 if(process.env.PATRO_TEST==='1')return ''
 if(process.env.GEMINI_API_KEY)return process.env.GEMINI_API_KEY
 try{return parseEnv(await readFile('.env','utf8')).GEMINI_API_KEY}catch{return ''}
}
const cache=new Map()
const clean=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ').trim()
const conditions=['needs renovation','good','renovated']
export function subject(x){
 const street=typeof x.street==='string'?x.street.trim():''
 if(!/^[\p{L}\d .’'/-]{2,90}$/u.test(street)||!/[\p{L}]{2}/u.test(street)||
 !/^(?:[1-9]|10)$/.test(x.district)||!['0','1','2'].includes(x.condition)||
 !['1','2','3','4+'].includes(x.rooms)||!(Number(x.area)>=15&&Number(x.area)<=300))throw Error('invalid')
 return {street,area:Number(x.area),rooms:x.rooms,district:Number(x.district),condition:Number(x.condition)}
}
async function download(url){
 const old=cache.get(url)
 if(old?.until>Date.now())return old.pending
 const pending=fetch(url,{redirect:'error',signal:AbortSignal.timeout(7000),headers:{'User-Agent':'rest4rent/1.0 (Prague property comparison)'}}).then(async r=>{
  if(!r.ok)throw Error('source '+r.status)
  return r.text()
 }).catch(e=>{cache.delete(url);throw e})
 if(cache.size>=100)cache.delete(cache.keys().next().value)
 cache.set(url,{pending,until:Date.now()+900000})
 return pending
}
async function locate(x){
 const url=new URL('https://photon.komoot.io/api/')
 url.search=new URLSearchParams({q:x.street+' Praha '+x.district,limit:12,lang:'default'})
 const {features}=await (await fetch(url,{signal:AbortSignal.timeout(8000)})).json()
 const [,road,number]=clean(x.street).match(/^(.+?)(?:\s+(\d+(?:\/\d+)?[a-z]?))?$/)
 const match=features.find(({properties:p,geometry:g})=>{
  const [lon,lat]=g.coordinates
  if(p.countrycode!=='CZ'||lon<14.2||lon>14.72||lat<49.93||lat>50.2)return false
  if(![p.city,p.district].some(v=>clean(v||'').replace(/^obvod /,'')==='praha '+x.district))return false
  if(!number)return p.type==='street'&&clean(p.name||'')===road
  const n=clean(p.housenumber||'')
  return clean(p.street||'')===road&&(number===n||number===n.split('/').at(-1))
 })
 return match?.geometry.coordinates
}
const kms=([a,b],[c,d])=>Math.hypot((a-c)*71.4,(b-d)*111.2)
export function listings(html,x){
 const rows=[]
 for(const m of html.matchAll(/<h2[^>]*>\s*<a href="(https:\/\/realitymix\.cz\/detail\/praha\/[a-z\d-]+\.html)"[^>]*>\s*<span>Prodej bytu, (\d\+(?:kk|1)), (\d+) m²<\/span>\s*<\/a>\s*<\/h2>\s*<p[^>]*>\s*([^<]+)<\/p>/gi)){
  const [,url,layout,size,location]=m
  const address=location.trim().replace(/\s+/g,' ')
  if(!address.split(', ').includes('Praha '+x.district)||Number(layout[0])!==parseInt(x.rooms)||Math.abs(size/x.area-1)>.25)continue
  rows.push({url,layout,area:+size,address})
 }
 return rows
}
export function detail(html,row,point){
 const tag=name=>html.match(new RegExp('<span>'+name+':</span>\\s*<span>([^<]+)</span>'))?.[1]?.trim()
 const coords=html.match(/data-gps-lon="([\d.]+)" data-gps-lat="([\d.]+)"/)
 const price=Number(html.match(/<td>Cena:<\/td>\s*<td>([\s\d]+)Kč/)?.[1].replace(/\s/g,''))
 const desc=clean((html.split('advert-description__text-inner-inner">')[1]||'').split('</div>')[0].replace(/<[^>]*>/g,' '))
 if(!coords||tag('Vlastnictví')!=='osobní'||!(price>0)||tag('Dispozice bytu')!==row.layout||
 /rezervovano|prodano|druzstevni vlastnictvi|podil na byte|nebytovy prostor/.test(desc))return
 const distance=kms(point,coords.slice(1).map(Number))
 if(!(distance<=3))return
 const building=clean(tag('Stav objektu')||'')
 let condition=null,proxy=false
 if(/(?:byt|jednotk)[^.!?]{0,55}(?:pred rekonstrukci|v puvodnim stavu|vyzaduje rekonstrukci)/.test(desc))condition=0
 else if(/(?:nove|cerstve|kompletne) (?:zrekonstruovany|zrekonstruovana) (?:byt|apartman|jednotka)/.test(desc)||/(?:byt|jednotk)[^.!?]{0,55}(?:po (?:kompletni |celkove |nove )?rekonstrukci|nove zrekonstruovan)/.test(desc))condition=2
 else if(/byt[^.!?]{0,50}(?:dobrem|vybornem) stavu/.test(desc))condition=1
 else{
  proxy=true
  if(/pred rekonstrukci|spatny/.test(building))condition=0
  else if(/dobry/.test(building))condition=1
  else if(/po rekonstrukci|novostavba/.test(building))condition=2
 }
 return {...row,price,distance:+distance.toFixed(2),condition,proxy,unit:Math.round(price/row.area)}
}
async function candidates(x,point){
 const rooms=parseInt(x.rooms)
 const pages=await Promise.allSettled(['kk','1'].map(async suffix=>{
  const url='https://realitymix.cz/reality/byty/'+rooms+'%2B'+suffix+'/prodej/praha/praha-'+x.district
  return listings(await download(url),x)
 }))
 if(pages.every(r=>r.status==='rejected'))throw Error('source')
 const street=clean(x.street).replace(/\s+\d.*$/,'')
 const priority=r=>Math.abs(r.area-x.area)/x.area-(clean(r.address.split(',')[0])===street?1:0)
 const rows=pages.flatMap(p=>p.value||[]).sort((a,b)=>priority(a)-priority(b)).slice(0,10)
 const found=[],seen=new Set()
 let successes=0
 async function worker(){
  while(rows.length){
   const row=rows.shift()
   try{
    const html=await download(row.url)
    successes++
    const d=detail(html,row,point)
    if(!d||d.condition===null||Math.abs(d.condition-x.condition)>1)continue
    const key=d.address+d.area+d.layout
    if(seen.has(key))continue
    seen.add(key)
    found.push(d)
   }catch{}
  }
 }
 if(rows.length){
  await Promise.all([worker(),worker(),worker()])
  if(!successes)throw Error('source')
 }
 return found.sort((a,b)=>a.distance-b.distance)
}
const schema={type:'object',properties:{
 ranking:{type:'array',items:{type:'integer'}},summary:{type:'string'}
},required:['ranking','summary']}
export async function rank(x,items,lang,key,request=fetch){
 const model=process.env.GEMINI_MODEL||'gemini-3.1-flash-lite'
 const input={subject:{district:x.district,rooms:x.rooms,area:x.area,condition:conditions[x.condition]},
 offers:items.map((r,id)=>({id,layout:r.layout,area:r.area,distanceKm:r.distance,condition:conditions[r.condition],
 conditionEvidence:r.proxy?'building only':'apartment',askingCZK:r.price,perSqmCZK:r.unit}))}
 const text='You are comparing Prague apartments. Rank the best 3 to 5 distinct offer IDs, most comparable first. Prioritize nearby units of similar size and condition. Treat building condition as weak evidence only. Exclude outliers. Return fewer than 3 if insufficient. Write summary in '+({ru:'Russian',en:'English',cs:'Czech'})[lang]+'. Explain the strongest comparison and limitations in two short sentences. No prices, IDs, markup, forecasts or invented facts. The server computes a weighted median. Data: '+JSON.stringify(input)
 const response=await request('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{
 method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},signal:AbortSignal.timeout(18000),
 body:JSON.stringify({contents:[{parts:[{text}]}],generationConfig:{responseMimeType:'application/json',responseJsonSchema:schema}})})
 if(!response.ok)throw Error('Gemini HTTP '+response.status)
 const result=JSON.parse((await response.json()).candidates[0].content.parts.filter(p=>!p.thought).map(p=>p.text).join(''))
 const ids=result.ranking
 if(!Array.isArray(ids)||ids.length>5||new Set(ids).size!==ids.length||ids.some(i=>!Number.isInteger(i)||!items[i])||typeof result.summary!=='string'||!result.summary.trim())throw Error('Gemini response invalid')
 return {items:ids.map(i=>items[i]),summary:result.summary.slice(0,650)}
}
export function calculate(x,items,gemini){
 const weight=r=>1/(1+r.distance+5*Math.abs(r.area/x.area-1)+Math.abs(r.condition-x.condition)*(r.proxy?1:2)+(r.proxy?.5:0))
 const sorted=items.map((r,i)=>({...r,w:weight(r)*(gemini?1-i*.1:1)})).sort((a,b)=>a.unit-b.unit)
 if(sorted.length<3)return null
 let remain=sorted.reduce((sum,r)=>sum+r.w,0)/2
 const median=sorted.find(r=>(remain-=r.w)<=0)
 const price=r=>Math.round(x.area*r.unit/10000)*10000
 return {low:price(sorted[0]),high:price(sorted.at(-1)),mid:price(median)}
}
export function trimOutliers(items){
 if(items.length<3)return items
 const units=items.map(d=>d.unit).sort((a,b)=>a-b)
 const median=(units[Math.floor((units.length-1)/2)]+units[Math.floor(units.length/2)])/2
 return items.filter(d=>Math.abs(d.unit/median-1)<=.35)
}
export async function estimate(x,lang){
 const result={...x,items:[],status:'source',checked:new Date().toISOString()}
 try{
  const point=await locate(x)
  if(!point)return {...result,status:'address'}
  const items=trimOutliers(await candidates(x,point))
  if(items.length<3)return {...result,items,status:'few'}
  const score=r=>r.distance+5*Math.abs(r.area/x.area-1)+Math.abs(r.condition-x.condition)+(r.proxy?.5:0)
  result.items=items.sort((a,b)=>score(a)-score(b)).slice(0,5)
  result.status='noKey'
  const key=await apiKey()
  if(key){
   try{
    const ranked=await rank(x,items,lang,key)
    if(ranked.items.length<3)return {...result,items:ranked.items,status:'few'}
    Object.assign(result,ranked,{status:'gemini'})
   }catch(e){console.warn('Gemini:',e.message.slice(0,70));result.status='modelError'}
  }
  return {...result,...calculate(x,result.items,result.status==='gemini')}
 }catch(e){console.warn('Comparison unavailable:',e.name);return result}
}
