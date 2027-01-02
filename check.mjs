import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {labelsFor} from './public/ui.js'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
const file=(await mkdtemp(tmpdir()+'/patro-'))+'/test.ndjson'
const base='http://127.0.0.1:4891'
const app=spawn(process.execPath,['server.mjs'],{env:{...process.env,NODE_ENV:'test',DATABASE_URL:'',HOST:'127.0.0.1',GEMINI_API_KEY:'',PATRO_TEST:'1',PORT:'4891',SITE_URL:base,LEADS_FILE:file}})
let browser
try{
app.stderr.pipe(process.stderr)
await Promise.race([once(app.stdout,'data'),once(app,'exit').then(()=>{throw Error('Test server exited before startup')})])
browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage()
const errors=[]
page.on('pageerror',err=>errors.push(err))
page.setDefaultTimeout(4500)
const dial=await browser.newPage({viewport:{width:320,height:640}})
const response=await dial.goto(base+'/call#bad')
assert.match(response.headers()['x-robots-tag'],/noindex/)
assert.equal(await dial.locator('a[href]').count(),0)
await dial.goto('about:blank')
await dial.goto(base+'/call#+12025550147',{waitUntil:'commit'})
await dial.locator('#dial').waitFor({timeout:4500})
assert.equal(await dial.locator('#dial').getAttribute('href'),'tel:+12025550147')
assert.equal(await dial.evaluate(()=>location.hash),'')
assert(await dial.locator('#dial').isVisible())
assert(await dial.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
await dial.close()
const paths=[...(await (await fetch(base+'/sitemap.xml')).text()).matchAll(/<loc>(.*?)<\/loc>/g)]
assert.equal(paths.length,60)
assert.equal(new Set(paths.map(m=>m[1])).size,paths.length)
assert((await (await fetch(base+'/robots.txt')).text()).includes('Sitemap: '+base+'/sitemap.xml'))
for(const [,url] of paths){
 assert.equal(new URL(url).origin,base)
 assert(!/\/(admin|call|healthz|nabidky)(\/|$)/.test(new URL(url).pathname))
}
for(const [,url] of paths){
 const html=await (await fetch(url)).text()
 assert(html.includes('rel="canonical" href="'+url+'"'))
 assert.equal((html.match(/<h1>/g)||[]).length,1,url)
 assert.equal((html.match(/rel="alternate"/g)||[]).length,4,url)
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph']
 assert(graph.some(e=>e.url===url))
 assert.match(html,/<title>.* \| rest4rent<\/title>/)
 assert(html.includes('property="og:site_name" content="rest4rent"'))
 assert(graph.some(e=>e['@type']==='RealEstateAgent'&&e.name==='rest4rent'))
 assert(graph.every(e=>e['@type']!=='WebSite'||e.name==='rest4rent'))
 if(url.endsWith('/o-nas')){
  assert(graph.some(e=>e['@type']==='AboutPage'))
  const person=graph.find(e=>e['@type']==='Person')
  assert.equal(person.name,'Artem Starikov')
  assert.equal(graph.find(e=>e['@type']==='RealEstateAgent').founder['@id'],person['@id'])
  assert.equal(person.identifier.value,'21281378')
  assert(html.includes('IČO '+person.identifier.value))
  assert(html.includes('href="tel:'+person.telephone+'"'))
  assert(html.includes('href="mailto:'+person.email+'"'))
  assert.equal(graph.find(e=>e['@type']==='FAQPage').mainEntity.length,8)
  assert.equal((html.match(/<details>/g)||[]).length,8)
 }
 assert(!html.includes('Patro'))
 assert(!/undefined|\$\{/.test(html),url)
 if(!url.includes('/ru/'))assert(!/[А-Яа-я]/.test(html))
}
for(const lang of ['cs','ru','en']){
 const t=labelsFor(lang),prefix=lang==='cs'?'':'/'+lang
 for(const width of [1440,1024,900,768,320,375,390]){
 await page.setViewportSize({width,height:950})
 await page.goto(base+prefix+'/')
 await page.evaluate(()=>document.fonts.ready)
 assert.equal(await page.innerText('header .logo'),'rest4rent')
 assert.equal(await page.locator('html').getAttribute('lang'),lang)
 if(width===1440||width===390)await page.screenshot({path:'rest4rent-'+lang+'-'+width+'.jpg',quality:90})
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 await page.goto(base+prefix+'/o-nas')
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900})
  await page.evaluate(()=>document.fonts.ready)
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 assert.equal(await page.innerText('#artem h2'),lang==='ru'?'Артём Стариков':'Artem Starikov')
 assert.equal(await page.getAttribute('#contact a:first-child','href'),'tel:+420773152421')
 assert.equal(await page.getAttribute('#contact a:last-child','href'),'mailto:restconsult@seznam.cz')
 await page.click('details:first-child summary')
 await page.click('#contact button')
 await page.waitForSelector('dialog [name=phone]')
 await page.goto(base+prefix+'/')
 await page.click('[data-filter="2"]')
 assert.equal(await page.locator('.lot:visible').count(),1)
 await page.click('.lot:visible')
 assert.equal(await page.innerText('#ask'),t.similar)
 assert(page.url().includes('/nabidky/'))
 await page.click('#ask')
 await page.click('#close')
 await page.goto(base+prefix+'/')
 await page.click('.actions [data-value]')
 await page.selectOption('[name=district]','2')
 await page.fill('[name=street]','Korunní')
 await page.fill('[name=area]','60')
 await page.click('dialog .btn')
 await page.click('dialog .btn')
 await page.waitForSelector('#sell',{timeout:50000})
 assert(await page.locator('#comps a').count()>=3)
 console.log(await page.innerText('.mid'))
 assert.equal(await page.innerText('#sell'),t.sell)
 await page.click('#sell')
 await page.fill('[name=name]','Test')
 await page.fill('[name=phone]','+420 000 000 000')
 await page.check('[name=consent]')
 await page.click('dialog .btn')
 await page.getByText(t.saved).waitFor()
 await page.goto(base+prefix+'/journal/ceny-praha')
 await page.click('.langs a[lang="en"]')
 assert.equal(page.url(),base+'/en/journal/ceny-praha')
 console.log(lang,'OK')
}
assert.deepEqual((await readFile(file,'utf8')).trim().split('\n').map(l=>JSON.parse(l).lang),['cs','ru','en'])
assert.deepEqual(errors,[])
}finally{await browser?.close();app.kill()}
