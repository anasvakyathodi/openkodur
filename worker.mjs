import {answerAI} from './inference.mjs'
import {handle} from './docs/openkodur.mjs'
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
 const headers={'Access-Control-Allow-Origin':origin||u.origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Accept, MCP-Protocol-Version','Cache-Control':'no-store','Vary':'Origin'}
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(req.method!=='POST')return new Response(null,{status:405,headers:{...headers,Allow:'POST, OPTIONS'}})
 if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return new Response(null,{status:415,headers})
 if(Number(req.headers.get('content-length'))>32768)return new Response(null,{status:413,headers})
 try{
  let raw=''
  for await(const chunk of req.body.pipeThrough(new TextDecoderStream())){raw+=chunk;if(raw.length>32768)return new Response(null,{status:413,headers})}
  const m=JSON.parse(raw)
  if(!m||Array.isArray(m)||typeof m!=='object')throw Error()
  const get=env.localLoad||load
  if(u.pathname==='/ask'){
   if(!origin||!env.NVIDIA_API_KEY||!env.AI_LIMIT)return new Response(null,{status:503,headers})
   const {success}=await env.AI_LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'local'})
   if(!success)return new Response(null,{status:429,headers})
   if(typeof m.query!=='string'||m.query.length>240)return new Response(null,{status:400,headers})
   try{return Response.json(await answerAI(m,env,get),{headers})}
   catch{return new Response(null,{status:503,headers})}
  }
  let r=await handle(m,get)
  return r?Response.json(r,{headers}):new Response(null,{status:202,headers})
 }catch{return Response.json({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Invalid request'}},{status:400,headers})}
}}
