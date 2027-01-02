import test from 'node:test'
import assert from 'node:assert/strict'
import {notifyLead} from './telegram.mjs'

const env={TELEGRAM_BOT_TOKEN:'123:fake',TELEGRAM_CHAT_ID:'-123',SITE_URL:'https://example.org'}
const lead={id:'test',propertyId:23,lang:'ru',date:'2026-01-01T10:00:00Z',name:'Test',phone:'+420000000000',topic:'Test topic',estimate:{street:'Private'}}
test('Telegram sends a private CRM link with optional contact details',async()=>{
 let body
 const send=async(url,options)=>{
  body=JSON.parse(options.body)
  return Response.json({ok:true})
 }
 assert.equal(await notifyLead(lead,{},send),undefined)
 assert.equal(body,undefined)
 assert.equal(await notifyLead(lead,env,send),true)
 assert.equal(body.chat_id,'-123')
 assert.match(body.text,/№23/)
 assert.doesNotMatch(body.text,/Test|420000|Private/)
 assert.equal(body.reply_markup.inline_keyboard[0][0].url,'https://example.org/admin#lead=test')
 assert.equal(body.reply_markup.inline_keyboard[0].length,1)
 await notifyLead({...lead,phone:'+420 (000) 000-000'},{...env,TELEGRAM_INCLUDE_CONTACTS:'true'},send)
 assert.deepEqual(body.reply_markup.inline_keyboard,[[
  {text:'Открыть заявку в CRM',url:'https://example.org/admin#lead=test'},
  {text:'Позвонить',url:'https://example.org/call#'+lead.phone}
 ]])
 assert.ok(body.text.includes(lead.phone))
 assert.doesNotMatch(body.text,/Private/)
})
test('Telegram failures are contained',async()=>{
 assert.equal(await notifyLead(lead,env,async()=>{throw Error()}),false)
 assert.equal(await notifyLead(lead,env,async()=>new Response('',{status:403})),false)
})
