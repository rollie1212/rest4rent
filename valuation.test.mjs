import {test} from 'node:test'
import assert from 'node:assert/strict'
import {subject,trimOutliers,calculate,rank,detail,listings} from './valuation.mjs'
const x=subject({area:'60',street:'Korunní',condition:'1',district:'2',rooms:'2'})
const items=[180000,190000,200000,310000].map(unit=>({area:60,layout:'2+kk',distance:1,condition:1,unit,price:unit*60}))
test('validates input and suppresses thin samples',()=>{
 assert.throws(()=>subject({...x,condition:'9'}))
 assert.equal(calculate(x,items.slice(0,2)),null)
 const clean=trimOutliers(items)
 assert.equal(clean.length,3)
 assert.deepEqual(calculate(x,clean,false),{mid:11400000,low:10800000,high:12000000})
})
test('reads offer and distinguishes building and apartment condition',()=>{
 const html='<h2><a href="https://realitymix.cz/detail/praha/test-1.html"><span>Prodej bytu, 2+kk, 60 m²</span></a></h2><p>Korunní, Praha 2, Vinohrady</p>'
 const row=listings(html,x)[0]
 const card='<span>Dispozice bytu:</span><span>2+kk</span><span>Vlastnictví:</span><span>osobní</span><span>Stav objektu:</span><span>dobrý</span><td>Cena:</td><td>11 400 000 Kč</td><div data-gps-lon="14.44" data-gps-lat="50.07">'
 assert.equal(detail(card,row,[14.44,50.07]).proxy,true)
 assert.equal(detail(card,row,[14.51,50.1]),undefined)
 assert.equal(detail(card+'<div class="advert-description__text-inner-inner">Byt je po rekonstrukci.</div>',row,[14.44,50.07]).condition,2)
})
test('Gemini receives no street and can select only existing unique listings',async()=>{
 const stub=ranking=>async(url,request)=>{
 assert(!request.body.includes(x.street))
 assert(request.body.includes('distanceKm'))
 return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({ranking,summary:'Test'})}]}}]})
 }
 const result=await rank(x,items,'ru','test',stub([2,0,1]))
 assert.equal(result.items[0].unit,200000)
 await assert.rejects(rank(x,items,'cs','test',stub([0,1,1])))
 await assert.rejects(rank(x,items,'en','test',stub([0,1,8])))
})
