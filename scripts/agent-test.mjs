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
const unsafe=await invoke('Valiyad voters',[[call('delete'),call('wards',{ward:500})],'1761 [1]'])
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
const repaired=await invoke('Valiyad voters',[[call('wards',{ward:13})],'Valiyad \uFFFD [1]','1761 voters [1]'])
assert.equal(repaired.r.ai,'1761 voters [1]')
