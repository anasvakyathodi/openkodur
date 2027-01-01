import {handle} from './openkodur.mjs'

// In-memory MCP transport. This transport runs locally. Optional AI is handled separately.
export function connect(D){
 let id=0
 async function rpc(method,params={},notify=false){
  const request={jsonrpc:'2.0',method,params,...(notify?{}:{id:++id})}
  const reply=await handle(request,()=>D)
  if(notify)return
  if(reply?.id!==request.id||reply.error||reply.result?.isError)throw Error(method)
  return reply.result
 }
 const ready=(async()=>{
  await rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'Kodur assistant',version:'1.0'}})
  await rpc('notifications/initialized',{},true)
  return (await rpc('tools/list')).tools.map(t=>t.name)
 })()
 async function call(name,args){
  if(!(await ready).includes(name))throw Error(name)
  const page=async offset=>JSON.parse((await rpc('tools/call',{name,arguments:{...args,offset}})).content[0].text)
  const first=await page(0)
  while(first.next_offset!=null){
   const next=await page(first.next_offset)
   first.rows.push(...next.rows)
   first.references.push(...next.references)
   first.next_offset=next.next_offset
  }
  return first
 }
 async function answer(query,language,evidence_id){
  const r=await call('ask',{query,language,evidence_id})
  if(r.kind==='projects'&&r.rows.length===1&&!r.rows[0].spent_INR){
   const trace=await call('followup',{project:r.rows[0].project})
   r.rows[0].trace=trace.rows[0]
  }
  if(r.kind==='benefits'&&r.rows.some(x=>x.name.startsWith('2026–27'))){
   const data=await call('sulekha',{year:'2026-2027',query:'വയോജന'})
   for(const x of r.rows){
    const plan=data.rows.find(p=>x.name.startsWith('2026–27 #'+p.project+' ·'))
    if(plan)x.plan=plan
   }
  }
  return r
 }
 return {ready,call,answer}
}
