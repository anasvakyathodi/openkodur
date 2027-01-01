import {answerAI} from './inference.mjs'
import {handle,channel,checkHTTP,isModern} from './docs/openkodur.mjs'
import {names} from './docs/engine.mjs'
let cache,expires=0
async function load(){
 if(cache&&Date.now()<expires)return cache
 const d={}
 await Promise.all(names.map(async n=>{
  const r=await fetch('https://anasvakyathodi.github.io/openkodur/data/'+n+'.json',{signal:AbortSignal.timeout(15000)})
  if(!r.ok)throw Error('No records')
  d[n]=await r.json()
 }))
 cache=d;expires=Date.now()+300000;return d
}
export default {async fetch(req,env={}){
 const u=new URL(req.url)
 if(!['/mcp','/ask'].includes(u.pathname))return Response.redirect('https://anasvakyathodi.github.io/openkodur/#data',302)
 const origin=req.headers.get('origin')
 if(origin&&origin!==u.origin&&origin!=='https://anasvakyathodi.github.io')return new Response(null,{status:403})
 const headers={'Access-Control-Allow-Origin':origin||u.origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name','Cache-Control':'no-store','Vary':'Origin'}
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(req.method!=='POST')return new Response(null,{status:405,headers:{...headers,Allow:'POST, OPTIONS'}})
 if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return new Response(null,{status:415,headers})
 if(Number(req.headers.get('content-length'))>32768)return new Response(null,{status:413,headers})
 try{
  let raw=''
  for await(const chunk of req.body.pipeThrough(new TextDecoderStream())){raw+=chunk;if(raw.length>32768)return new Response(null,{status:413,headers})}
  const m=JSON.parse(raw)
  if(!m||Array.isArray(m)||typeof m!=='object')return Response.json({jsonrpc:'2.0',id:null,error:{code:-32600,message:'Invalid request'}},{status:400,headers})
  const get=env.localLoad||load
  if(u.pathname==='/ask'){
   const mode=m.provider??'auto'
   if(!['auto','groq','nvidia'].includes(mode))return new Response(null,{status:400,headers})
   const configured=mode==='auto'?(env.GROQ_API_KEY||env.NVIDIA_API_KEY):mode==='groq'?env.GROQ_API_KEY:env.NVIDIA_API_KEY
   if(!origin||!configured||!env.AI_LIMIT)return new Response(null,{status:503,headers})
   const {success}=await env.AI_LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'local'})
   if(!success)return Response.json({retryAfter:60},{status:429,headers:{...headers,'Retry-After':'60'}})
   if(typeof m.query!=='string'||m.query.length>240)return new Response(null,{status:400,headers})
   try{return Response.json(await answerAI(m,env,get),{headers})}
   catch(e){
    if(e.retryAfter)return Response.json({retryAfter:e.retryAfter},{status:429,headers:{...headers,'Retry-After':String(e.retryAfter)}})
    return new Response(null,{status:503,headers})
   }
  }
  const mismatch=checkHTTP(m,req.headers)
  if(mismatch)return Response.json(mismatch,{status:400,headers})
  const modern=isModern(m),meta=m.params?._meta
  const status=r=>r?.error?(modern&&r.error.code===-32601?404:r.error.code===-32603?500:400):200
  const wantsStream=m.method==='subscriptions/listen'||meta?.progressToken!==undefined||meta?.['io.modelcontextprotocol/logLevel']
  if(wantsStream&&m.id!==undefined&&req.headers.get('accept')?.includes('text/event-stream')){
   const ctrl=new AbortController(),encoder=new TextEncoder()
   req.signal?.addEventListener('abort',()=>ctrl.abort(),{once:true})
   let start
   const ready=new Promise(resolve=>{start=resolve})
   const stream=new ReadableStream({
    start(controller){
     const send=x=>{
      if(ctrl.signal.aborted)return
      start(null)
      controller.enqueue(encoder.encode('data: '+JSON.stringify(x)+'\n\n'))
     }
     handle(m,get,channel(send,ctrl.signal)).then(reply=>{
      if(ctrl.signal.aborted)return
      start(reply)
      if(reply)send(reply)
      controller.close()
     }).catch(()=>{ctrl.abort();start({jsonrpc:'2.0',id:m.id,error:{code:-32603,message:'Stream failed'}});controller.close()})
    },
    cancel(){ctrl.abort()}
   })
   const first=await ready
   if(first?.error)return Response.json(first,{status:status(first),headers})
   return new Response(stream,{headers:{...headers,'Content-Type':'text/event-stream','X-Accel-Buffering':'no'}})
  }
  const r=await handle(m,get)
  return r?Response.json(r,{status:status(r),headers}):new Response(null,{status:202,headers})
 }catch{return Response.json({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}},{status:400,headers})}
}}
