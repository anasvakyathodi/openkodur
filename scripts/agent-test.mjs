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
  const next=steps.shift()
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
 if(t.name==='projects')assert(sent[1].evidence[0].summary.shown>15)
}
const prev={question:'valiyad enthokke project vannu',answer:'10 entries [1]'}
const {r,sent}=await invoke('athil zero ethokke?',[[call('followup',{project:145}),call('project_context',{project:323,year:'2025-2026'})],'#145 and #323 [1].'],[prev])
assert.equal(r.sources.length,3)
assert.equal(sent[0].history[0].question,prev.question)
assert.deepEqual(sent[0].evidence[0].summary.zero_spending.sort(),[145,323])
assert.equal((await invoke('My ID 123456789012',[])).sent.length,0)
assert.equal((await invoke('hello',[[call('wards',{ward:13})],'99,999 [1]'])).r,null)
assert.equal((await invoke('hello',[[call('wards',{ward:13})],'1761 [2]'])).r,null)
const unsafe=await invoke('Valiyad',[[call('delete'),call('wards',{ward:500})],'1761 [1]'])
assert.deepEqual(unsafe.r.tools,['ask'])
console.log('All 22 MCP tools, pagination, follow-up calls, citations and guardrails passed')
const women=await invoke('and how many are women?',['884 women [1]'],[{question:'How many voters are in Valiyad?'}])
assert.equal(women.sent[0].evidence[0].records[0].roll_f,884)
assert.equal(women.r.sources[0].total,1)
const single=await invoke('athil 145 entha sambhaviche?',['Project 145 [1]'],[{question:'Valiyad projects',context:'2025-26'}, {question:'athil ethokke zero aanu?',context:'projects VALIYAD zero spending'}])
assert.match(single.r.ai,/#145/)
assert.match(single.r.ai,/do not establish/)
assert(single.r.sources[0].urls.some(u=>u.includes('G265307')))
assert.equal(single.r.sources[0].total,1)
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
// Fresh reads retain the subject even when the next question lacks a noun.
const ledger=await invoke('2025-26 project 323 nu ethra paisa vechu?',[])
assert.equal(ledger.r.sources[0].tool,'projects')
assert.match(ledger.r.ai,/1,00,000/)
const spent=await invoke('athil ethra chelavayi?',[],[{question:'2025-26 project 323 nu ethra paisa vechu?'}])
assert.match(spent.r.ai,/₹0/)
const scheme=await invoke('vardhakya pension kittan entha yogyatha?',['60 years [1]'])
assert.equal(scheme.r.sources[0].tool,'benefits')
const docs=await invoke('athinu enthu rekha venam?',['Two application copies [1]'],[{question:'vardhakya pension kittan entha yogyatha?',lookup:scheme.r.sources[0].lookup}])
assert.match(docs.r.ai,/Old age pension application documents/)
const shared=await invoke('What is the evidence for shared roads between Valiyad and East Kodur?',['Report page 15 [1]'])
assert.equal(shared.sent[0].evidence[0].records[0].id,'shared-roads')
const maps=await invoke('Ward 13 mapil enthokke sthalangal und?',['17 places [1]'])
assert.equal(maps.r.sources[0].tool,'places')
const switched=await invoke('Ward 5 voters?',['Ward 5 [1]'],[{question:'Ward 13 mapil enthokke sthalangal und?',lookup:maps.r.sources[0].lookup}])
assert.equal(switched.sent[0].evidence[0].records[0].WardNumber,5)
const life=await invoke('LIFE Mission vazhi veedu kittan evide nokkanam?',[])
assert.match(life.r.ai,/does not confirm whether applications are open/)
assert.equal(life.r.sources[0].urls[0],'https://lifemission.kerala.gov.in/en')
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
const mapSummary=await invoke('ward 13 mapil entha ullathu?',['NONE'])
assert.match(mapSummary.r.ai,/17 mapped places/)
const register=await invoke('2026-27 Sulekha Valiyad projects',['NONE'])
assert.match(register.r.ai,/#207/)
assert.match(register.r.ai,/#251/)
const full=await invoke('2025-26 project 145 full details',['NONE'])
assert.match(full.r.ai,/4,23,709/)
const historic=await invoke('2020 ward 10 election il aara jayiche?',[])
assert.match(historic.r.ai,/does not name the winner/)
assert.match(historic.r.ai,/607 votes/)
assert.equal(historic.sent.length,0)
const {valid}=await import('../inference.mjs')
assert(valid('FY 2026‑27 [1]',[{year:'2026-2027'}],'en'))
assert(!valid('FY 2025‑26 [1]',[{year:'2026-2027'}],'en'))
