import {about,aboutPage,founder} from './about.mjs'
import {admin} from './admin.mjs'
import {estimate as valueApartment,subject} from './valuation.mjs'
import {randomUUID} from 'node:crypto'
import {notifyLead} from './telegram.mjs'
import http from 'node:http'
import {setup,listings,saveLead,health,persistent} from './store.mjs'
import {readFile} from 'node:fs/promises'
import {labelsFor} from './public/ui.js'
import {journals} from './articles.mjs'
import {articles,source,report,prices,growth} from './market.mjs'
const port=Number(process.env.PORT||4173), base=process.env.SITE_URL||'http://localhost:'+port
const arrow='<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>'
import {languages,root,esc as escape,head,paths,pathFor,sectionFor,available,imageFor,sitemap} from './seo.mjs'
import {pages} from './pages.mjs'
function render(path,lang,properties){
const t=labelsFor(lang), articles=journals[lang], prefix=root(lang)
const money=n=>n.toLocaleString(lang)+' Kč'
const switcher=languages.map(l=>`<a lang="${l}" hreflang="${l}" href="${root(l)+path}" ${lang===l?'aria-current="page"':''}>${l==='cs'?'CZ':l.toUpperCase()}</a>`).join('')
const logo=`<a class="logo" href="${prefix}/"><svg width="40" height="42" viewBox="0 0 40 42" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M3 39V19a17 17 0 0 1 34 0v20M9 39V19a11 11 0 0 1 22 0v20M15 39V19a5 5 0 0 1 10 0v20"/></svg>rest4rent</a>`
const types=[t.all,t.flats,t.cafes,t.restaurants,...pages[lang].home.slice(2,4)]
const options=prices.map((p,i)=>`<option value="${i+1}">Praha ${i+1}</option>`).join('')
const estimate=`<button class="btn" data-value>${t.estimate} ${arrow}</button>`
const links=articles.map(([id,n],i)=>`<a href="${prefix}/journal/${id}"><small>${i<3?t.analysis:i<5?t.business:t.flats}</small>${n}${arrow}</a>`).join('')
const table=`<table><tr><th>${t.district}</th><th>${t.price}</th><th>${t.growth}</th></tr>`+prices.map((p,i)=>`<tr><td>Praha ${i+1}</td><td>${money(p)}</td><td>+${growth[i].toLocaleString(lang)} %</td></tr>`).join('')+'</table>'
const copy=pages[lang], words=copy.home
const key=Object.keys(paths).find(k=>paths[k]===path)
const p=properties.find(item=>pathFor(item)===path)
const a=articles.find(x=>path==='/journal/'+x[0])
if(path!=='/'&&!a&&!p&&!key)return
const idx=articles.indexOf(a)
const titleOf=x=>x.title[lang]||x.title.cs
const profile=about[lang]
const title=key==='about'?profile.title:p?titleOf(p):a?a[1]:key?copy[key][0]:words[1]
const description=p&&(p.description[lang]||p.description.cs||'')
const desc=key==='about'?profile.desc:p?[p.location,p.area+' '+t.sqm,(p.rent?t.transfer:t.sale)+' '+money(p.price),p.rent?t.rent+' '+money(p.rent)+t.monthly:'',description.replace(/\s+/g,' ').slice(0,95)].filter(Boolean).join(' · '):a?a[2]:key?copy[key][1]:t.subtitle
const image=p?imageFor(p):'/4.webp'
const extra=[]
let kind='WebPage',entity={}
const crumbs=[['rest4rent','/']]
const categories=['cafes','bars','bistros','restaurants','shops']
if(p||categories.includes(key)){
 const parent=(p?.category===1)?'flats':'business'
 crumbs.push([copy[parent][0],paths[parent]])
 if(p&&parent==='business')crumbs.push([copy[sectionFor(p)][0],paths[sectionFor(p)]])
}
if(a)crumbs.push([copy.journal[0],paths.journal])
if(path!=='/')crumbs.push([key==='about'?profile.label:title,path])
const breadcrumbs=path==='/'?'':`<div class="crumbs">${crumbs.map(([n,h],i)=>i===crumbs.length-1?`<span aria-current="page">${escape(n)}</span>`:`<a href="${prefix+h}">${escape(n)}</a>`).join(' / ')}</div>`
const topics=keys=>`<div class="topics">${keys.map(k=>`<a href="${prefix+paths[k]}">${copy[k][0]}</a>`).join('')}</div>`
function info(x){
 return `<div class="meta"><span>${escape(x.location)}${x.demo?' · '+t.example:''}</span><span>${x.area.toLocaleString(lang)} ${t.sqm}</span></div>`
}
function price(x){
 return `<div class="price"><span>${x.rent?t.transfer:t.sale}</span> <b>${money(x.price)}</b></div>${x.rent?`<div class="price"><span>${t.rent}</span> ${money(x.rent)}${t.monthly}</div>`:''}`
}
function cards(items){
 const real=items.filter(x=>!x.demo&&available(x,lang))
 if(real.length)extra.push({'@type':'ItemList',itemListElement:real.map((x,i)=>({'@type':'ListItem',position:i+1,name:titleOf(x),url:base+prefix+pathFor(x)}))})
 return `<div class="grid">${items.map(x=>`<a class="lot" href="${prefix+pathFor(x)}" data-type="${x.category}" data-id="${x.id}"><div class="pic"><img loading="lazy" src="${imageFor(x)}${x.photos?.length?'?thumb':''}" alt="${escape(titleOf(x))}"></div>${info(x)}<strong>${escape(titleOf(x))}</strong>${price(x)}</a>`).join('')}</div>`
}
function detail(){
 const photos=p.photos||[]
 const date=p.updated_at||p.created_at
 const similar=properties.filter(x=>x.id!==p.id&&(x.category===1)===(p.category===1)&&x.demo===p.demo).sort((a,b)=>Number(b.category===p.category)-Number(a.category===p.category)).slice(0,3)
 if(p.category===1)kind='RealEstateListing'
 entity={dateCreated:p.created_at,dateModified:p.updated_at,mainEntity:{'@type':'Offer',name:title,price:p.price,priceCurrency:'CZK',url:base+prefix+path,image:base+image,description}}
 return `<section class="detail"><div><div class="pic"><img src="${image}" alt="${escape(title)}" fetchpriority="high"></div>
 <div class="gallery">${photos.map((id,i)=>`<a href="/media/${id}.webp" data-gallery="${i}" aria-current="${i===0}"><img src="/media/${id}.webp?thumb" alt="${escape(title)} · ${i+1}"></a>`).join('')}</div></div>
 <div>${info(p)}<h1>${escape(title)}</h1>${price(p)}
 <button class="btn" id="ask" data-property="${p.id}">${p.demo?t.similar:t.detailsRequest}</button>
 ${date?`<small>${words[p.updated_at?6:5]} <time datetime="${date.toISOString()}">${date.toLocaleDateString(lang,{timeZone:'Europe/Prague'})}</time></small>`:''}</div></section>
 <section class="description">${escape(description)}</section>
 ${similar.length?`<section><h2>${words[4]}</h2>${cards(similar)}</section>`:''}`
}
function landing(){
 if(key==='about'){
  kind='AboutPage'
  entity={mainEntity:{'@id':base+'/#rest4rent'},headline:profile.heading}
  extra.push(founder(lang,base))
  extra.push({'@type':'FAQPage',mainEntity:profile.questions.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))})
  return aboutPage(lang,prefix,arrow)
 }
 const [name,intro,question,answer]=copy[key]
 if(key==='journal')return `<section id="journal"><h1>${name}</h1><p>${intro}</p>${links}</section>`
 const service=['valuation','sell'].includes(key)
 const group=properties.filter(x=>key==='business'?x.category!==1:sectionFor(x)===key)
 const flats=['flats','valuation'].includes(key)
 extra.push({'@type':'FAQPage',mainEntity:[{'@type':'Question',name:question,acceptedAnswer:{'@type':'Answer',text:answer}}]})
 const cta=flats?estimate:`<button class="btn" data-contact="${name}">${t.discuss} ${arrow}</button>`
 if(service)entity.mainEntity={'@type':'Service',name,areaServed:'Praha',provider:{'@id':base+'/#rest4rent'}}
 else kind='CollectionPage'
 return `<section class="landing"><h1>${name}</h1><p>${intro}</p>
 ${key==='business'?topics(categories):''}
 ${service?'':group.length?cards(group):`<p class="note">${t.empty}</p>`}
 <div class="answer"><h2>${question}</h2><p>${answer}</p>${cta}</div>
 ${topics(flats?['journal','valuation','flats'].filter(k=>k!==key):['business','sell','journal'].filter(k=>k!==key))}</section>`
}
function home(){
return `<section class="hero"><div class="copy">
<h1>${escape(words[0])}<br><em>${t.prague}</em></h1>
<p>${t.subtitle}</p>
<div class="actions">${estimate}<a href="#catalog">${t.browse} ${arrow}</a></div></div>
<figure><img id="scene" src="/4.webp" fetchpriority="high" alt="${t.view}"><figcaption><span class="index" aria-hidden="true">01 / 04</span><svg width="19" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.6" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg><span id="place" aria-live="polite">Vinohrady, Praha 2</span><button aria-label="${t.prev}" data-slide="-1">${arrow}</button><button aria-label="${t.next}" data-slide="1">${arrow}</button></figcaption></figure>
</section>
<section id="catalog"><div class="row"><h2>${t.listings}</h2><div class="tabs">${types.map((s,i)=>`<button data-filter="${i}" aria-pressed="${!i}">${s}</button>`).join('')}</div></div>
${properties.some(p=>p.demo)?`<p class="note">${t.demo}</p>`:''}<p id="empty" role="status" ${properties.length?'hidden':''}>${t.empty}</p>${cards(properties)}
${topics(['business','flats','sell'])}
</section>
<section class="band"><div><h2>${t.planning}</h2>${t.before}</div>${estimate}</section>
<section id="journal"><h2>${t.journal}</h2>${links}</section>`
}
if(a){kind='Article';entity.headline=title}
if(path==='/')kind='WebSite'
const body=p?detail():key?landing():a?`<article><a href="${prefix}/journal">${t.backJournal}</a><h1>${a[1]}</h1><p>${desc}</p>${!idx?table:''}<h2>${a[3]}</h2><p>${a[4]}</p><h2>${a[5]}</h2><p>${a[6]}</p>${idx<3?`<p>${t.sources} <a href="${report}">Deloitte Real Index</a> ${t.and} <a href="${source}">Europe Mapped</a>.</p>`:''}${idx===3||idx===4?`<button class="btn" data-contact>${t.discuss}</button>`:estimate}${topics(idx===3||idx===4?['business','sell']:['flats','valuation'])}<div id="journal">${links.split('</a>')[(idx+1)%articles.length]}</a></div></article>`:home()
return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${head({base,path,lang,title,desc,image,kind,entity,crumbs,property:p,extra})}
<link rel="stylesheet" href="/main.css"><script type="module" src="/client.js"></script></head>
<body data-db="${persistent}" class="v1"><header>${logo}<nav id="primary"><a href="${prefix}/#catalog">${t.catalog}</a><a href="${prefix}${paths.valuation}">${t.valuation}</a><a href="${prefix}/journal">${t.analysis}</a><a href="${prefix}/o-nas">${profile.label}</a></nav><div class="langs">${switcher}</div><button id="menu" aria-controls="primary" aria-label="${t.menu}" aria-expanded="false"><svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 8h20M2 16h20"/></svg></button></header>
<main>${breadcrumbs}${body}</main>
<footer>${logo}<span>${t.city}</span><a href="${prefix}/#catalog">${t.catalog}</a><a href="${prefix}/journal">${t.analysis}</a><a href="${prefix}/o-nas#contact">${t.contacts}</a></footer>
<dialog aria-label="${t.request}"><button id="close" aria-label="${t.close}">×</button><div id="panel"></div></dialog>
<template id="districts">${options}</template></body></html>`
}
const reports=new Map()
const requests=[]
async function appraisal(x,lang){
 const query=subject(x)
 const now=Date.now()
 while(requests.length&&requests[0]<now-60000)requests.shift()
 if(requests.length>=12)throw Error('rate')
 requests.push(now)
 for(const [id,r] of reports)if(r.expires<now)reports.delete(id)
 const report=await valueApartment(query,lang)
 const reportId=randomUUID()
 reports.set(reportId,{report,expires:now+1800000})
 return {...report,reportId}
}
await setup()
const attempts=[]
http.createServer(async(req,res)=>{
 const send=(type,s,status=200)=>{res.writeHead(status,{'Cache-Control':(type.startsWith('image/')&&!req.url.includes('media/'))||type==='font/woff2'?'public, max-age=86400':'no-store','Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",'Referrer-Policy':'strict-origin-when-cross-origin','Content-Type':type+'; charset=utf-8','X-Content-Type-Options':'nosniff'});res.end(s)}
 let lang='cs'
 try{
 const u=new URL(req.url,base)
 const legacyHost=req.headers.host?.split(':')[0].toLowerCase()
 if(base==='https://www.rest4rent.eu'&&['rest4rent-production.up.railway.app','rest4rent.eu'].includes(legacyHost)
    &&['GET','HEAD'].includes(req.method)&&u.pathname!=='/healthz'){
  res.writeHead(308,{Location:base+u.pathname+u.search})
  return res.end()
 }
 if(/^\/(admin|media)(\/|$)/.test(u.pathname))return await admin(req,res,u,base,send)
 lang=languages.find(l=>root(l)&&u.pathname.startsWith(root(l)+'/'))||'cs'
 const path=u.pathname.slice(root(lang).length)
 if(['/ru','/en'].includes(path)){res.writeHead(308,{Location:path+'/'});return res.end()}
 if(u.pathname==='/call'&&['GET','HEAD'].includes(req.method)){
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  return send('text/html',await readFile('call.html'))
 }
 if(path==='/healthz'){await health();return send('text/plain','ok')}
 if(req.method==='POST'){
 if(!['/estimate','/lead'].includes(path))return send('text/plain','',404)
 const now=Date.now()
 while(attempts.length&&attempts[0]<now-60000)attempts.shift()
 if(attempts.length>=60)return send('application/json','{}',429)
 attempts.push(now)
 if(req.headers['content-type']!=='application/json'||(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host))throw Error()
 let raw='';req.setEncoding('utf8');for await(const chunk of req){raw+=chunk;if(raw.length>5000)throw Error()}
 const x=JSON.parse(raw)
 if(path==='/estimate')return send('application/json',JSON.stringify(await appraisal(x,lang)))
 if(path!='/lead'||x.consent!=='on'||!/^\+?[\d ()-]{7,25}$/.test(x.phone)||x.phone.replace(/\D/g,'').length<7||x.phone.replace(/\D/g,'').length>15||!x.name.trim())throw Error()
 if(typeof x.name!=='string'||x.name.length>80||typeof x.phone!=='string'||typeof x.topic!=='string'||x.topic.length>250)throw Error('invalid')
 const previous=reports.get(x.reportId)
 const report=previous?.expires>Date.now()?previous.report:null
 const id=typeof x.id==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(x.id)?x.id:randomUUID()
 const record={id,propertyId:Number.isSafeInteger(x.propertyId)?x.propertyId:null,lang,date:new Date().toISOString(),name:x.name.trim(),phone:x.phone,consent:true,topic:x.topic,estimate:x.area?(report||subject(x)):null}
 if(await saveLead(record))void notifyLead(record)
 return send('application/json','{"ok":true}')
 }
 if(path==='/robots.txt')return send('text/plain','User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /healthz\nSitemap: '+base+'/sitemap.xml')
 if(path==='/sitemap.xml')return send('application/xml',sitemap(base,articles,await listings()))
 if(/^\/[a-z0-9-]+\.(css|js|woff2|webp)$/.test(path))return send(({css:'text/css',js:'text/javascript',woff2:'font/woff2',webp:'image/webp'})[path.split('.')[1]],await readFile('public'+path.slice(0)))
 const html=render(path,lang,path==='/'||path.startsWith('/nabidky/')||Object.values(paths).includes(path)?await listings():[])
 return html?send('text/html',html):send('text/plain',labelsFor(lang).notFound,404)
 }catch(e){
 const status=e.code==='ENOENT'?404:e.message==='rate'?429:e.code?503:400
 if(status===503)console.error('Service error',e.code)
 send('text/plain',labelsFor(lang).error,status)
 }
}).listen(port,process.env.HOST||'127.0.0.1',()=>console.log(base))
