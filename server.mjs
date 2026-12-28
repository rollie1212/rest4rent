import {admin} from './admin.mjs'
import {estimate as valueApartment,subject} from './valuation.mjs'
import {randomUUID} from 'node:crypto'
import http from 'node:http'
import {setup,listings,saveLead,health,persistent} from './store.mjs'
import {readFile} from 'node:fs/promises'
import {labelsFor} from './public/ui.js'
import {journals} from './articles.mjs'
import {articles,source,report,prices,growth} from './market.mjs'
const port=Number(process.env.PORT||4173), base=process.env.SITE_URL||'http://localhost:'+port
const arrow='<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>'
const languages=['cs','ru','en']
const root=lang=>lang==='cs'?'':'/'+lang
const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function render(path,lang,properties){
const t=labelsFor(lang), articles=journals[lang], prefix=root(lang)
const money=n=>n.toLocaleString(lang)+' Kč'
const switcher=languages.map(l=>`<a lang="${l}" hreflang="${l}" href="${root(l)+path}" ${lang===l?'aria-current="page"':''}>${l==='cs'?'CZ':l.toUpperCase()}</a>`).join('')
const logo=`<a class="logo" href="${prefix}/"><svg width="40" height="42" viewBox="0 0 40 42" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M3 39V19a17 17 0 0 1 34 0v20M9 39V19a11 11 0 0 1 22 0v20M15 39V19a5 5 0 0 1 10 0v20"/></svg>Patro</a>`
const types=[t.all,t.flats,t.cafes,t.restaurants]
const lots=properties.map(p=>[p.image,p.category,escape(p.title[lang]??p.title.cs),escape(p.location),p.area.toLocaleString(lang),p.price,p.rent,escape(p.description[lang]??p.description.cs),p.id,p.demo,p.photos||[]])
const options=prices.map((p,i)=>`<option value="${i+1}">Praha ${i+1}</option>`).join('')
const estimate=`<button class="btn" data-value>${t.estimate} ${arrow}</button>`
const links=articles.map(([id,n],i)=>`<a href="${prefix}/journal/${id}"><small>${i<3?t.analysis:i<5?t.business:t.flats}</small>${n}${arrow}</a>`).join('')
const table=`<table><tr><th>${t.district}</th><th>${t.price}</th><th>${t.growth}</th></tr>`+prices.map((p,i)=>`<tr><td>Praha ${i+1}</td><td>${money(p)}</td><td>+${growth[i].toLocaleString(lang)} %</td></tr>`).join('')+'</table>'
function home(){
return `<section class="hero"><div class="copy">
<h1>${t.property}<br><em>${t.prague}</em></h1>
<p>${t.subtitle}</p>
<div class="actions">${estimate}<a href="#catalog">${t.browse} ${arrow}</a></div></div>
<figure><img id="scene" src="/4.webp" alt="${t.view}"><figcaption><span class="index" aria-hidden="true">01 / 04</span><svg width="19" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.6" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg><span id="place" aria-live="polite">Vinohrady, Praha 2</span><button aria-label="${t.prev}" data-slide="-1">${arrow}</button><button aria-label="${t.next}" data-slide="1">${arrow}</button></figcaption></figure>
</section>
<section id="catalog"><div class="row"><h2>${t.listings}</h2><div class="tabs">${types.map((s,i)=>`<button data-filter="${i}" aria-pressed="${!i}">${s}</button>`).join('')}</div></div>
${properties.some(p=>p.demo)?`<p class="note">${t.demo}</p>`:''}<p id="empty" role="status" ${lots.length?'hidden':''}>${t.empty}</p><div class="grid">${lots.map(([img,type,n,l,a,p,r,d,id,demo,photos])=>`<button class="lot" data-type="${type}" data-id="${id}" data-demo="${demo}" data-photos="${photos.join(',')}"><div class="pic"><img loading="lazy" src="${photos.length?'/media/'+photos[0]+'.webp?thumb':'/'+img+'.webp'}" alt=""></div><div class="meta"><span>${l}${demo?' · '+t.example:''}</span><span>${a} ${t.sqm}</span></div><strong>${n}</strong><div class="price"><span>${r?t.transfer:t.sale}</span> <b>${money(p)}</b></div>${r?`<div class="price"><span>${t.rent}</span> ${money(r)}${t.monthly}</div>`:''}<template>${d}</template></button>`).join('')}</div>
</section>
<section class="band"><div><h2>${t.planning}</h2>${t.before}</div>${estimate}</section>
<section id="journal"><h2>${t.journal}</h2>${links}</section>`
}
const v=1
const a=articles.find(x=>path==='/journal/'+x[0])
if(path!=='/'&&!a)return
const title=(a?a[1]:t.title)+' | Patro'
const desc=a?a[2]:t.description
const idx=articles.indexOf(a)
return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${base+prefix+path}"><meta property="og:title" content="${title}"><meta property="og:image" content="${base}/4.webp"><link rel="stylesheet" href="/main.css">${[...languages,'x-default'].map(l=>`<link rel="alternate" hreflang="${l}" href="${base+root(l==='x-default'?'cs':l)+path}">`).join('')}<script type="module" src="/client.js"></script>
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':a?'Article':'WebSite',name:title,headline:a?.[1],description:desc,url:base+prefix+path,inLanguage:lang})}</script></head>
<body data-db="${persistent}" class="v${v}"><header>${logo}<nav id="primary"><a href="${prefix}/#catalog">${t.catalog}</a><button data-value>${t.valuation}</button><a href="${prefix}/#journal">${t.analysis}</a><button data-contact>${t.contacts}</button></nav><div class="langs">${switcher}</div><button id="menu" aria-controls="primary" aria-label="${t.menu}" aria-expanded="false"><svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 8h20M2 16h20"/></svg></button></header>
<main>${a?`<article><a href="${prefix}/#journal">${t.backJournal}</a><h1>${a[1]}</h1><p>${desc}</p>${!idx?table:''}<h2>${a[3]}</h2><p>${a[4]}</p><h2>${a[5]}</h2><p>${a[6]}</p>${idx<3?`<p>${t.sources} <a href="${report}">Deloitte Real Index</a> ${t.and} <a href="${source}">Europe Mapped</a>.</p>`:''}${idx===3||idx===4?`<button class="btn" data-contact>${t.discuss}</button>`:estimate}<div id="journal">${links.split('</a>')[(idx+1)%articles.length]}</a></div></article>`:home(v)}</main>
<footer>${logo}<span>${t.city}</span><a href="${prefix}/#catalog">${t.catalog}</a><a href="${prefix}/#journal">${t.analysis}</a><button data-contact>${t.contacts}</button></footer>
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
const paths=['/',...articles.map(a=>'/journal/'+a[0])]
const routes=languages.flatMap(l=>paths.map(p=>root(l)+p))
await setup()
const attempts=[]
http.createServer(async(req,res)=>{
 const send=(type,s,status=200)=>{res.writeHead(status,{'Cache-Control':(type.startsWith('image/')&&!req.url.includes('media/'))||type==='font/woff2'?'public, max-age=86400':'no-store','Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",'Referrer-Policy':'strict-origin-when-cross-origin','Content-Type':type+'; charset=utf-8','X-Content-Type-Options':'nosniff'});res.end(s)}
 let lang='cs'
 try{
 const u=new URL(req.url,base)
 if(/^\/(admin|media)(\/|$)/.test(u.pathname))return await admin(req,res,u,base,send)
 lang=languages.find(l=>root(l)&&u.pathname.startsWith(root(l)+'/'))||'cs'
 const path=u.pathname.slice(root(lang).length)
 if(['/ru','/en'].includes(path)){res.writeHead(308,{Location:path+'/'});return res.end()}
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
 await saveLead(record)
 return send('application/json','{"ok":true}')
 }
 if(path==='/robots.txt')return send('text/plain','User-agent: *\nAllow: /\nSitemap: '+base+'/sitemap.xml')
 if(path==='/sitemap.xml')return send('application/xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+routes.map(r=>'<url><loc>'+base+r+'</loc></url>').join('')+'</urlset>')
 if(/^\/[a-z0-9-]+\.(css|js|woff2|webp)$/.test(path))return send(({css:'text/css',js:'text/javascript',woff2:'font/woff2',webp:'image/webp'})[path.split('.')[1]],await readFile('public'+path.slice(0)))
 const html=render(path,lang,path==='/'?await listings():[])
 return html?send('text/html',html):send('text/plain',labelsFor(lang).notFound,404)
 }catch(e){
 const status=e.code==='ENOENT'?404:e.message==='rate'?429:e.code?503:400
 if(status===503)console.error('Service error',e.code)
 send('text/plain',labelsFor(lang).error,status)
 }
}).listen(port,process.env.HOST||'127.0.0.1',()=>console.log(base))
