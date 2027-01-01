import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {names} from '../docs/engine.mjs'
import {handle,channel,revision} from '../docs/openkodur.mjs'
import worker from '../worker.mjs'
const d=Object.fromEntries(names.map(n=>[n,JSON.parse(readFileSync('docs/data/'+n+'.json'))]))
const get=async()=>d
const prefix='io.modelcontextprotocol/',v=prefix+'protocolVersion',caps=prefix+'clientCapabilities'
let id=0
const req=(method,params={},meta={})=>({jsonrpc:'2.0',id:++id,method,params:{...params,_meta:{[v]:revision,[caps]:{},...meta}}})
async function rpc(method,args,meta){
 const r=await handle(req(method,args,meta),get)
 assert(!r.error,JSON.stringify(r.error))
 assert.equal(r.result.resultType,'complete')
 assert.equal(r.result._meta[prefix+'serverInfo'].name,'openkodur')
 return r.result
}
const discovery=await rpc('server/discover')
assert(discovery.supportedVersions.includes(revision))
assert.equal(discovery.cacheScope,'public')
assert.equal((await handle(req('server/discover',{},{[v]:'2099-01-01'}),get)).error.code,-32022)
assert.equal((await handle(req('tools/list',{},{[caps]:null}),get)).error.code,-32602)
const catalog=await rpc('resources/list')
assert.equal(catalog.resources.length,names.length)
for(const {uri,name} of catalog.resources){
 const {contents,ttlMs}=await rpc('resources/read',{uri})
 assert.equal(ttlMs,0)
 assert.deepEqual(JSON.parse(contents[0].text),d[name])
}
assert.equal((await rpc('resources/templates/list')).resourceTemplates.length,3)
for(const path of ['ward/13','school/18458','project/2025-2026/145']){
 const result=await rpc('resources/read',{uri:'kodur://records/'+path})
 assert(result.contents[0].text.includes('https://'))
}
assert.equal((await handle(req('resources/read',{uri:'file:///etc/hosts'}),get)).error.code,-32602)
for(const p of (await rpc('prompts/list')).prompts){
 const args={}
 for(const a of p.arguments){
  const {completion}=await rpc('completion/complete',{ref:{type:'ref/prompt',name:p.name},argument:{name:a.name,value:''},context:{arguments:args}})
  assert(completion.values.length>0&&completion.values.length<=100)
  args[a.name]=completion.values[0]
 }
 assert((await rpc('prompts/get',{name:p.name,arguments:args})).messages.length)
}
const opts={name:'wards',arguments:{ward:13}}
const result=await rpc('tools/call',opts)
assert.deepEqual(JSON.parse(result.content[0].text),result.structuredContent)
assert.equal(result.content[1].type,'resource_link')
assert((await rpc('tools/call',{name:'wards',arguments:{ward:38}})).isError)
const repeated=d.workrecords.find(x=>d.workrecords.some(y=>y.project===x.project&&x.year!==y.year))
const q={name:'project_context',arguments:{project:repeated.project}}
const form={[caps]:{elicitation:{form:{}}}}
assert.equal((await handle(req('tools/call',q,form),get)).result.resultType,'input_required')
const picked=await rpc('tools/call',{...q,inputResponses:{year:{action:'accept',content:{year:repeated.year}}}},form)
assert.equal(picked.structuredContent.rows.length,1)
assert.equal(picked.structuredContent.rows[0].year,repeated.year)
const post=(m,headers={})=>worker.fetch(new Request('https://openkodur.example/mcp',{method:'POST',body:JSON.stringify(m),headers:{Accept:'application/json, text/event-stream','Content-Type':'application/json','Mcp-Method':m.method,'MCP-Protocol-Version':revision,...headers}}),{localLoad:get})
const conflict=await post(req('tools/call',opts),{'Mcp-Name':'projects'})
assert.equal(conflict.status,400)
assert.equal((await conflict.json()).error.code,-32020)
assert.equal((await post(req('unknown'))).status,404)
const progress=await post(req('tools/call',opts,{progressToken:1,[prefix+'logLevel']:'info'}),{'Mcp-Name':'=?base64?d2FyZHM=?='})
assert.equal(progress.headers.get('content-type'),'text/event-stream')
const events=(await progress.text()).trim().split('\n\n').map(s=>JSON.parse(s.slice(6)))
assert.deepEqual(events.map(x=>x.method),['notifications/progress','notifications/message','notifications/progress',undefined])
const uri=catalog.resources[0].uri
const listen=req('subscriptions/listen',{notifications:{resourceSubscriptions:[uri]}})
const ctrl=new AbortController(),eventsSeen=[]
let calls=0
await handle(listen,async()=>calls++?{...d,projects:[]}:d,channel(x=>{eventsSeen.push(x);if(eventsSeen.length===2)ctrl.abort()},ctrl.signal,3))
assert.deepEqual(eventsSeen.map(x=>x.method),['notifications/subscriptions/acknowledged','notifications/resources/updated'])
assert(eventsSeen.every(x=>x.params._meta[prefix+'subscriptionId']===listen.id))
console.log('MCP discovery, resources, templates, prompts, completion, structured results, forms, SSE, metadata and subscription tests passed')
