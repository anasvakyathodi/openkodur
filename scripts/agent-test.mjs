import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {names} from '../docs/engine.mjs'
import {handle} from '../docs/openkodur.mjs'
import {answerAI} from '../inference.mjs'
const data=Object.fromEntries(names.map(n=>[n,JSON.parse(readFileSync('docs/data/'+n+'.json'))]))
const load=async()=>data
const {result:{tools}}=await handle({jsonrpc:'2.0',id:1,method:'tools/list'},load)
const original=globalThis.fetch
const invoke=async (query,steps,history=[])=>{
 const sent=[]
 globalThis.fetch=async (u,o)=>{
  assert.equal(u,'https://integrate.api.nvidia.com/v1/chat/completions')
  sent.push(JSON.parse(JSON.parse(o.body).messages[1].content))
  const next=steps.shift()??'NONE'
  return Response.json({choices:[{message:{content:typeof next==='string'?next:JSON.stringify({calls:next})}}]})
 }
 try{
  const r=await answerAI({query,history},{NVIDIA_API_KEY:'test'},load)
  return {r,sent}
 }finally{globalThis.fetch=original}
}
const call=(name,args={})=>({name,arguments:args})
for(const t of tools){
 const {r,sent}=await invoke('test',[[call(t.name,t.name==='ask'?{query:'Valiyad projects'}:{})],'Public record [1].'])
 assert.equal(sent[0].tools.length,22)
 assert.equal(r?.sources[0].tool,t.name,t.name)
 assert(r.sources[0].urls[0].startsWith('https://'))
 if(t.name==='projects')assert(sent[1].evidence[0].summary.shown>1)
}
const prev={question:'valiyad enthokke project vannu',answer:'10 entries [1]'}
const {r,sent}=await invoke('athil zero ethokke?',[[call('ask',{query:'Valiyad projects'}),call('followup',{project:145}),call('project_context',{project:323,year:'2025-2026'})],'#145 and #323 [1].'],[prev])
assert.equal(r.sources.length,3)
assert.equal(sent[0].history[0].question,prev.question)
assert.deepEqual(sent[1].evidence[0].summary.zero_spending.sort(),[145,323])
assert.equal((await invoke('My ID 123456789012',[])).sent.length,0)
assert.equal((await invoke('hello',[[call('wards',{ward:13})],'99,999 [1]'])).r,null)
assert.equal((await invoke('hello',[[call('wards',{ward:13})],'1761 [2]'])).r,null)
const unsafe=await invoke('Valiyad',[[call('delete'),call('wards',{ward:500})],'1761 [1]'])
assert.equal(unsafe.r,null)
console.log('All 22 MCP tools, pagination, follow-up calls, citations and guardrails passed')
const women=await invoke('and how many are women?',[[call('wards',{ward:13})],'884 women [1]'],[{question:'How many voters are in Valiyad?'}])
assert.equal(women.sent[1].evidence[0].records[0].roll_f,884)
assert.equal(women.r.sources[0].total,1)
const single=await invoke('athil 145 entha sambhaviche?',[[call('project_context',{project:145,year:'2025-2026'})],'Project #145 spending does not establish progress [1]'],[{question:'Valiyad projects',context:'2025-26'}])
assert.equal(single.sent[1].evidence[0].records[0].ledger.spent_INR,0)
assert(single.r.sources[0].urls.some(u=>u.includes('G265307')))
const repaired=await invoke('Valiyad',[[call('wards',{ward:13})],'Valiyad \uFFFD [1]','1761 voters [1]'])
assert.equal(repaired.r.ai,'1761 voters [1]')
let calls=0
try{
 globalThis.fetch=async (u,o)=>{
  assert.equal(u,'https://api.groq.com/openai/v1/chat/completions')
  assert.equal(o.headers.Authorization,'Bearer test-groq')
  const payload=JSON.parse(o.body)
  assert.equal(payload.model,'openai/gpt-oss-120b')
  assert(!payload.chat_template_kwargs)
  const content=calls++?'1761 voters [1]':JSON.stringify({calls:[call('wards',{ward:13})]})
  return Response.json({choices:[{message:{content}}]})
 }
 const reply=await answerAI({provider:'groq',query:'Valiyad'},{GROQ_API_KEY:'test-groq',NVIDIA_API_KEY:'test-nvidia'},load)
 assert.equal(reply.model,'openai/gpt-oss-120b')
 assert.equal(reply.ai,'1761 voters [1]')
 assert.equal(calls,2)
}finally{globalThis.fetch=original}
try{
 let attempts=0
 globalThis.fetch=async()=>{attempts++;return new Response(null,{status:429,headers:{'Retry-After':'13'}})}
 const {default:worker}=await import('../worker.mjs')
 const req=new Request('https://example.org/ask',{method:'POST',headers:{Origin:'https://example.org','Content-Type':'application/json'},body:JSON.stringify({query:'Kodur',provider:'groq'})})
 const res=await worker.fetch(req,{GROQ_API_KEY:'test',AI_LIMIT:{limit:()=>({success:true})},localLoad:load})
 assert.equal(res.status,429)
 assert.equal(res.headers.get('Retry-After'),'13')
 assert.equal((await res.json()).retryAfter,13)
 assert.equal(attempts,1)
}finally{globalThis.fetch=original}
const {valid}=await import('../inference.mjs')
assert(valid('FY 2026‑27 [1]',[{year:'2026-2027'}],'en'))
assert(!valid('FY 2025‑26 [1]',[{year:'2026-2027'}],'en'))
