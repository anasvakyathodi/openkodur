import {buildPushPayload} from '@block65/webcrypto-web-push'
import {publicKey} from '../docs/push-key.mjs'
import {inbox,topics} from '../docs/notices.mjs'
const origin='https://anasvakyathodi.github.io'
const site=origin+'/openkodur/'
const minute=60000,day=1440*minute
// Check after the daily publication, then every six hours for late updates.
export const nextCheck=now=>Math.floor((now-100*minute)/(day/4)+1)*(day/4)+100*minute
export function validEndpoint(s){
 try{
  const u=new URL(s)
  if(typeof s!=='string'||s.length>2048||u.protocol!=='https:'||u.port||u.username||u.password||u.hash||u.href!==s)return false
  const h=u.hostname
  return (h==='fcm.googleapis.com'&&/^\/((fcm|wp)\/send|wp)\/[\w:.-]+$/.test(u.pathname))||
   (h==='updates.push.services.mozilla.com'&&u.pathname.startsWith('/wpush/v'))||
   ((h==='web.push.apple.com'||h==='webpush.push.apple.com')&&u.pathname.length>10)||
   (h.endsWith('.notify.windows.com')&&u.pathname.startsWith('/w/'))
 }catch{return false}
}
async function data(){
 const [status,wards]=await Promise.all(['status','wards'].map(async name=>{
  const r=await fetch(site+'data/'+name+'.json',{signal:AbortSignal.timeout(12000)})
  if(!r.ok)throw Error('Data unavailable')
  return r.json()
 }))
 if(!status.checks||!status.watch||!wards.length)throw Error('Missing records')
 return {status,wards}
}
async function digest(value){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
 return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
}
export function matches(d,prefs){
 return inbox(d,prefs).selected.map(x=>x.id)
}
export async function deliver(env,sub,lang,count,transport=fetch,applicationKey=publicKey){
 const ml=lang==='ml'
 const body=count?(ml?'നിങ്ങളുടെ താൽപര്യങ്ങൾക്ക് ചേർന്ന പുതിയ അറിയിപ്പുകൾ: '+count:count+' new matching '+(count===1?'notice':'notices')+'. Tap to review.'):(ml?'പരീക്ഷണ അറിയിപ്പ് ലഭിച്ചു.':'Test notification received.')
 const payload=await buildPushPayload({data:JSON.stringify({body,test:!count}),options:{ttl:count?21600:120}},sub,
  {publicKey:applicationKey,privateKey:env.VAPID_PRIVATE_KEY,subject:site})
 const result=await transport(sub.endpoint,{...payload,redirect:'manual',signal:AbortSignal.timeout(10000)}).catch(()=>({status:504}))
 return result.status
}
export async function api(req,env,load=data,send=deliver){
 const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store'}
 const response=status=>new Response(null,{status,headers})
 if(req.headers.get('Origin')!==origin)return response(403)
 if(req.method==='OPTIONS')return response(204)
 if(req.method!=='POST'||!req.headers.get('Content-Type')?.startsWith('application/json'))return response(405)
 const path=new URL(req.url).pathname
 if(!['/save','/remove','/test'].includes(path))return response(404)
 if(!(await env.LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'local'})).success)return response(429)
 if(+req.headers.get('content-length')>5120)return response(413)
 let input
 try{
  let text=''
  for await(const part of req.body.pipeThrough(new TextDecoderStream())){
   text+=part
   if(text.length>5120)return response(413)
  }
  input=JSON.parse(text)
 }catch{return response(400)}
 const endpoint=input?.subscription?.endpoint,keys=input?.subscription?.keys
 if(!validEndpoint(endpoint)||!keys||typeof keys.auth!=='string'||!/^[\w-]{22}$/.test(keys.auth))return response(400)
 // The browser-held subscription secret authorizes management of just this row.
 const id=await digest(endpoint+'|'+keys.auth)
 const db=env.DB
 if(path==='/remove'){
  await db.prepare('DELETE FROM alerts WHERE id=?').bind(id).run()
  return response(204)
 }
 if(path==='/test'){
  const row=await db.prepare('SELECT subscription,prefs FROM alerts WHERE id=?').bind(id).first()
  if(!row)return response(404)
  const code=await send(env,JSON.parse(row.subscription),JSON.parse(row.prefs).lang,0)
  if([404,410].includes(code)){
   await db.prepare('DELETE FROM alerts WHERE id=?').bind(id).run()
   return response(410)
  }
  return response(code>=200&&code<300?204:code===504?504:502)
 }
 const {ward,topics:filters,lang}=input
 if(typeof ward!=='string'||!Array.isArray(filters)||filters.length>Object.keys(topics).length||
   filters.some(f=>typeof f!=='string'||!Object.hasOwn(topics,f))||!['ml','en'].includes(lang)||
   typeof keys.p256dh!=='string'||!/^[\w-]{87}$/.test(keys.p256dh))return response(400)
 try{
  const raw=Uint8Array.from(atob(keys.p256dh.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
  await crypto.subtle.importKey('raw',raw,{name:'ECDH',namedCurve:'P-256'},false,[])
 }catch{return response(400)}
 const d=await load()
 if(ward&&!d.wards.some(w=>String(w.WardNumber)===ward))return response(400)
 const prefs={ward,topics:filters,lang}
 const sub={endpoint,keys:{auth:keys.auth,p256dh:keys.p256dh}}
 const initial=matches(d,{})
 await db.prepare(`INSERT INTO alerts(id,subscription,prefs,seen,due) VALUES(?,?,?,?,?)
 ON CONFLICT(id) DO UPDATE SET prefs=excluded.prefs,subscription=excluded.subscription,failures=0`)
 .bind(id,JSON.stringify(sub),JSON.stringify(prefs),JSON.stringify(initial),nextCheck(Date.now())).run()
 return response(204)
}
export async function dispatch(env,now=Date.now(),load=data,send=deliver){
 const db=env.DB
 const {results}=await db.prepare('SELECT * FROM alerts WHERE due<=? ORDER BY due LIMIT 5').bind(now).all()
 if(!results.length)return
 const d=await load()
 for(const row of results){
  const prefs=JSON.parse(row.prefs),seen=new Set(JSON.parse(row.seen))
  const unseen=matches(d,prefs).filter(id=>!seen.has(id))
  const lease=now+5*minute
  const claim=await db.prepare('UPDATE alerts SET due=? WHERE id=? AND due=? AND prefs=?').bind(lease,row.id,row.due,row.prefs).run()
  if(!claim.meta.changes)continue
  let code=204
  if(unseen.length){
   try{code=await send(env,JSON.parse(row.subscription),prefs.lang,unseen.length)}
   catch{code=503}
  }
  if([404,410].includes(code)){
   await db.prepare('DELETE FROM alerts WHERE id=? AND due=?').bind(row.id,lease).run()
  }else if(code>=200&&code<300){
   for(const id of unseen)seen.add(id)
   await db.prepare('UPDATE alerts SET seen=?,due=?,failures=0 WHERE id=? AND due=?')
    .bind(JSON.stringify([...seen].slice(-500)),nextCheck(now),row.id,lease).run()
  }else{
   const delay=Math.min(360,10*2**Math.min(row.failures,6))
   await db.prepare('UPDATE alerts SET failures=failures+1,due=? WHERE id=? AND due=?')
    .bind(now+delay*minute,row.id,lease).run()
  }
 }
}
export default {
 async fetch(req,env){
  try{return await api(req,env)}catch{return new Response(null,{status:503,headers:{'Access-Control-Allow-Origin':origin}})}
 },
 async scheduled(event,env){await dispatch(env,event.scheduledTime)}
}
