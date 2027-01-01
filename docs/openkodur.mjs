#!/usr/bin/env node
import {ask,names,sec,gp} from './engine.mjs'


const base='https://anasvakyathodi.github.io/openkodur/'
let cache,until=0
async function load(){
 if(Date.now()<until)return cache
 const d={}
 await Promise.all(names.map(async n=>{
  const path='data/'+n+'.json'
  if(process.env.OPENKODUR_LOCAL==='1')d[n]=JSON.parse(await (await import('node:fs/promises')).readFile(new URL(path,import.meta.url),'utf8'))
  else {
   for(let i=0;i<2;i++)try{
    const r=await fetch(base+path,{signal:AbortSignal.timeout(15000)})
    if(!r.ok)throw Error('Source unavailable')
    d[n]=await r.json()
    break
   }catch(e){if(i)throw e}
  }
 }))
 cache=d;until=Date.now()+300000;return d
}
const tools=['ask','projects','wards','places','benefits','evidence','programmes','status','followup','sulekha','priorities','workrecords'].map((name,i)=>({name,description:['Ask a question in English or Malayalam. Place-name matches are not ward allocations.','2025–26 English project labels. Use project number, zero_only or query.','Current wards. Valiyad was 10, now 13. Electors are not population.','OpenStreetMap places. Radius in metres from Valiyad pin.','Benefit guides. Verify deadlines and intake.','Dated observations and sources.','State, district and local opportunities and links.','Source refresh status.','Trace 80 FY 2025–26 zero entries. Matching titles do not prove carryover.','Official Sulekha project rows. Use year 2026-2027 or 2025-2026.','Independent development proposals for Valiyad and Kodur with supporting evidence.','Tender notices and evidence gaps reviewed 1 Jan 2027. Use project and year. PAC and duration are estimates. Tender-only rows are outside the plan snapshot. Null means unverified.'][i],annotations:{readOnlyHint:true,destructiveHint:false},inputSchema:{type:'object',properties:{query:{type:'string',maxLength:250},offset:{type:'integer',minimum:0},...(name==='ask'?{evidence_id:{type:'string',description:'Optional id from the evidence tool to attach a specific record.'},language:{type:'string',enum:['ml','en','auto']}}:{}),...(['sulekha','workrecords'].includes(name)?{year:{type:'string',enum:['2026-2027','2025-2026']}}:{}),...(name==='workrecords'?{project:{type:'integer'}}:{}),...(['projects','followup','sulekha'].includes(name)?{project:{type:'integer'},zero_only:{type:'boolean'}}:{}),...(['places','wards'].includes(name)?{ward:{type:'integer',minimum:1,maximum:23},...(name==='places'?{radius_m:{type:'number',minimum:0}}:{})}:{})},required:name==='ask'?['query']:[],additionalProperties:false}}))
export async function handle(m,get=load){
 const {id,method,params={}}=m
 const ok=result=>({jsonrpc:'2.0',id,result})
 const err=(code,message)=>({jsonrpc:'2.0',id:id??null,error:{code,message}})
 if(!method||m.jsonrpc!=='2.0')return err(-32600,'Invalid request')
 if(id===undefined)return null
 if(method==='initialize')return ok({protocolVersion:['2024-11-05','2025-03-26','2025-06-18','2025-11-25'].includes(params.protocolVersion)?params.protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'openkodur',version:'1.0.0'},instructions:'Quote dates and sources. No official ward allocations, guaranteed benefits or proof of non-execution. Reply in the question language.'})
 if(method==='ping')return ok({})
 if(method==='tools/list')return ok({tools})
 if(method!=='tools/call')return err(-32601,'Method not found')
 const k=params.name,a=params.arguments||{},o=a.offset||0
 if(!tools.some(x=>x.name===k)||!Number.isInteger(o)||o<0||typeof(a.query??'')!=='string'||(a.query||'').length>250)return err(-32602,'Invalid tool or arguments')
 try{
 const d=await get(),q=(a.query||'').trim().toLowerCase(),r=k==='ask'?ask(d,q,a.language,a.evidence_id):{}
 let rows=r.rows??(k==='status'?[d.status]:d[k].filter(x=>(!a.year||a.year===x.year)&&(!q||JSON.stringify(x).toLowerCase().includes(q))&&(!a.ward||(x.WardNumber??x.ward)===a.ward)&&(!a.project||x.project===a.project)&&(!a.zero_only||x.spent_INR===0)&&(!a.radius_m||x.pin_m<=a.radius_m)))
 const res={...r,total:rows.length,offset:o,next_offset:o+15<rows.length?o+15:null,rows:rows.slice(o,o+15),checked:[k,r.kind].includes('workrecords')?'2027-01-01':([k,r.kind].some(x=>['sulekha','followup'].includes(x))?d.status.checks["Sulekha 2026–27"].checked:d.status.checked),source:r.source||(k==='wards'?sec:base+'#data'),context:'Projects FY 2025–26 • Sulekha FY 2025–26 and 2026–27 • title matches are unconfirmed • official directory '+gp+' • places © OpenStreetMap contributors, ODbL'}
 return ok({content:[{type:'text',text:JSON.stringify(res)}]})
 }catch(e){console.error(e.cause?.message||e.message);return ok({isError:true,content:[{type:'text',text:'Could not read the published records. Retry later.'}]})}
}
if(typeof process!=='undefined'&&process.argv?.[1]&&/openkodur(?:\.mjs)?$/.test(process.argv[1])){
 const {createInterface}=await import('node:readline')
 for await(const line of createInterface({input:process.stdin})){
  try{const r=await handle(JSON.parse(line));if(r)console.log(JSON.stringify(r))}
  catch{console.log(JSON.stringify({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}}))}
 }
}
