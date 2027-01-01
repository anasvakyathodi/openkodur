#!/usr/bin/env node
import {ask,quality,names,sec,gp,capabilities,limits,stationURL,plan} from './engine.mjs'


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
const old='2025-2026',current='2026-2027'
const key=(year,id)=>year+'#'+id
const indexes=new WeakMap()
export const guidance={
 identity:'Use year + project. Without a year, show separate results for reused numbers. A place name is not a ward allocation. Valiyad was Ward 10 in 2020 and is now Ward 13. The Palliyalthodi notice specifies Ward 18.',
 financial:'Ledger and Sulekha are overlapping views. Never add them. Missing spending is unknown. Zero spending does not establish non-execution or explain a delay.',
 procurement:'Use window plus serial to identify a tender item. Repeated notices and shared references are not additional spending. PAC excludes GST and LS. Notice dates are not work-order dates. Bid opening is scheduled, not confirmed. Allowed days are not completion dates. Never calculate completion from notice or bidding dates. Award reports and BOQ references are secondary leads.',
 links:'A shared tender item cites both project numbers. Exact titles and related projects are leads only. None of these links alone confirms administrative carryover. Priorities are independent proposals.',
 gaps:'Null means unverified. Ask Kodur GP for the signed order, agreement, sanctioned rate and quantity schedule, revisions, final measurements, bills, completion certificate and any carryover or cancellation decision.',
 mappings:base+'data/project-mappings.json',download:base+'data/workrecords.csv',archive:'https://tender.lsgkerala.gov.in/pages/displayTender.php?a=0&nameDist=10.0&namelbtype=5.0&namelocalbody=949&Start=1&Index=0'
}
export function projectIndex(d){
 if(indexes.has(d))return indexes.get(d)
 const index=new Map()
 function ensure(year,project){
  const id=key(year,project)
  if(!index.has(id))index.set(id,{id,year,project,ledger:null,sulekha:null,work:null,review:null,links:[],evidence:[],proposals:[]})
  return index.get(id)
 }
 for(const x of d.workrecords)ensure(x.year,x.project).work=x
 for(const x of d.projects)ensure(old,x.project).ledger=x
 for(const x of d.sulekha)ensure(x.year,x.project).sulekha=x
 const items=new Map()
 for(const x of index.values()){
  x.title=x.sulekha?.title||x.work?.title_ml||x.work?.title||x.ledger?.short_label
  x.label=x.ledger?.short_label||x.work?.title
  for(const n of x.work?.notices||[]){
   if(!n.references)continue
   const id=n.window+'#'+n.serial
   const other=items.get(id)
   if(other&&other.year!==x.year)join(x,other,'shared_tender_item',n.source,id)
   items.set(id,x)
  }
 }
 function join(a,b,basis,source,notice){
  if(!a||!b||a===b)return
  for(const [x,y] of [[a,b],[b,a]]){
   if(x.links.some(l=>l.id===y.id&&l.basis===basis&&l.notice===notice))continue
   const plan=y.ledger||y.sulekha
   x.links.push({id:y.id,basis,notice,source,carryover:'unconfirmed',title:y.title,outlay_INR:plan?.outlay_INR??null,spent_INR:plan?.spent_INR??null,plan_source:plan?.source,page:plan?.page,related_notices:y.work?.notices.map(n=>({window:n.window,serial:n.serial,source:n.source,notice_date:n.notice_date,bid_close_archive:n.bid_close_archive,bid_close_time:n.bid_close_time,scheduled_opening:n.scheduled_opening,opening_time:n.opening_time,estimate_PAC_INR:n.estimate_PAC_INR,allowed_days:n.allowed_days}))})
  }
 }
 for(const f of d.followup){
  const x=index.get(key(old,f.project))
  if(!x)continue
  x.review={reason:f.reason,carryover:f.carryover,reviewed:f.reviewed,note:f.note,note_ml:f.note_ml,links:f.links}
  for(const m of f.matches)join(x,index.get(key(current,m.project)),f.comparison==='Exact title'?'same_title':'related',m.source)
 }
 // An exact unique title is a search lead, never an administrative mapping.
 const titles=new Map()
 for(const x of index.values())if(x.sulekha){
  const title=x.sulekha.title.normalize().trim()
  if(!titles.has(title))titles.set(title,[])
  titles.get(title).push(x)
 }
 for(const pair of titles.values())if(pair.length===2&&pair[0].year!==pair[1].year)
  join(pair[0],pair[1],'same_title',pair[1].sulekha.source)
 for(const e of d.evidence){
  for(const n of e.projects_2025_26||[])index.get(key(old,n))?.evidence.push(e)
  for(const n of e.projects_2026_27||[])index.get(key(current,n))?.evidence.push(e)
 }
 for(const p of d.priorities)for(const n of p.projects_2026_27||[])index.get(key(current,n))?.proposals.push({name:p.name,ml:p.ml,scope:p.scope,sources:p.sources})
 for(const x of index.values()){
  const w=x.work
  if(/valiyad|വലിയാട/i.test(x.label+' '+x.title)){
   x.locality={name:'Valiyad',current_ward:13,ward_in_2020:10,basis:'title mention only',directory:sec}
   if(x.id===key(current,109))x.locality.notice_ward=18
  }
  x.evidence_level=!w?'not_reviewed':w.reported_award?'reported_award':w.notices.length?'tender_notice':'no_notice_linked'
  x.request_records=['signed work or purchase order','sanctioned itemised estimate and revisions','final measurement or utilisation report','actual completion certificate']
  if(x.review)x.request_records.push('recorded reason for zero expenditure and bill status')
  if(x.links.length)x.request_records.push('official project renumbering or carryover decision')
  const alt=index.get(key(x.year===old?current:old,x.project))
  if(alt)x.number_also_used_by=alt.id
  x.checked={tender_review:x.work?.reviewed,ledger_report:x.ledger?.report_date,sulekha_check:d.status.checks['Sulekha '+(x.year===old?'2025–26':'2026–27')]?.checked}
 }
 indexes.set(d,index)
 return index
}
export function mapping(x){
 return {id:x.id,year:x.year,project:x.project,title:x.title,label:x.label,register:x.work?.register,locality:x.locality,evidence_level:x.evidence_level,
  ledger_page:x.ledger?.page,sulekha_page:x.sulekha?.page,tender_id:x.work?.tender_id,boq:x.work?.boq,
  notices:x.work?.notices.map(n=>({window:n.window,serial:n.serial,source:n.source,notice_date:n.notice_date,bid_close_archive:n.bid_close_archive,bid_close_time:n.bid_close_time,scheduled_opening:n.scheduled_opening,opening_time:n.opening_time})),
  links:x.links.map(({id,basis,source,notice,carryover})=>({id,basis,source,notice,carryover})),
  evidence_ids:x.evidence.map(e=>e.id),proposals:x.proposals.map(p=>p.name)}
}
function enrich(d,kind,x){
 const index=projectIndex(d)
 if(kind==='evidence')return {...x,project_context:[...index.values()].filter(c=>c.evidence.includes(x))}
 const c=index.get(key(x.year||old,x.project))
 if(!c)return x
 const {work,ledger,sulekha,...rest}=c
 return {...x,project_context:{...rest,...(kind==='workrecords'?{}:{work}),...(kind==='projects'?{}:{ledger}),...(kind==='sulekha'?{}:{sulekha})}}
}
const contextTools=['project_context','project_mappings']
const contextual=['projects','workrecords','sulekha','followup','evidence']

function references(kind,x){
 const urls=new Set()
 const add=u=>{if(typeof u==='string'&&/^https:\/\//.test(u))urls.add(u)}
 function collect(v){
  if(!v||typeof v!=='object')return
  if(Array.isArray(v)){for(const entry of v)typeof entry==='string'?add(entry):collect(entry);return}
  for(const [k,u] of Object.entries(v)){
   if(['source','url','plan_source','listing','award_listing','profile','service_url','gazette','directory'].includes(k))add(u)
   else if(u&&typeof u==='object')collect(u)
  }
 }
 collect(x)
 if(kind==='wards'||kind==='choose'){
  add(sec);add(stationURL);add(base+'sources.txt');add(base+'data/WardShapes.geojson')
  add('https://worldcover2021.esa.int/');add(base+'data/Surface_m.tif');add(base+'data/Roads.geojson')
  if(kind==='choose')add('https://www.sec.kerala.gov.in/public/elercd/download/8c869ef0-ddcc-4147-85d6-004a8e08d06c#page=1027')
 }
 if(kind==='places'){add('https://www.openstreetmap.org/'+x.osm);add(base+'sources.txt')}
 if(kind==='project_mappings'||kind==='project_context'){
  if(x.ledger_page)add(plan+'#page='+x.ledger_page)
  if(x.sulekha_page)add('https://plan.lsgkerala.gov.in/formulation/Public.aspx')
  add(base+'data/project-mappings.json')
 }
 if(kind==='followup'||kind==='sulekha')add('https://plan.lsgkerala.gov.in/formulation/Public.aspx')
 if(kind==='status')add(base+'data/status.json')
 return [...urls]
}
const tools=['ask','projects','wards','places','benefits','evidence','programmes','status','followup','sulekha','priorities','workrecords',...contextTools,'capabilities','civic','polling_stations','elections','budget','accounts','services','quality'].map((name,i)=>({name,description:['Ask a question in English or Malayalam. Place-name matches are not ward allocations.','2025–26 English project labels. Use project number, zero_only or query.','Current wards. Valiyad was 10, now 13. Electors are not population.','OpenStreetMap places. Radius in metres from Valiyad pin.','Benefit guides. Verify deadlines and intake.','Dated observations and sources.','State, district and local opportunities and links.','Source refresh status.','Trace 80 FY 2025–26 zero entries. Matching titles do not prove carryover.','Official Sulekha project rows. Use year 2026-2027 or 2025-2026.','Independent development proposals for Valiyad and Kodur with supporting evidence.','Tender notices and evidence gaps reviewed 1 Jan 2027. Use project and year. PAC and duration are estimates. Tender-only rows are outside the plan snapshot. Null means unverified.','Start here for a project. Get spending, work notices, linked years, evidence, proposals and gaps. Use project and year, or query by place, tender ID, G window or BOQ.','Look up project keys, register pages, tender items, evidence IDs and cross-year link types. Use project_context to inspect each linked ID.','Start here to discover supported topics, tool names, example questions, sources and limitations in English and Malayalam.','Kodur profile, public office contacts, voter services and civil certificate links.','SEC polling station codes and locations by current ward. No individual assignments.','2025 elected members and 2020 candidate vote summaries. Filter by numeric election year and ward. Historical boundaries differ.','Budget summary and 233 comparative estimates for 2025–26 and 2026–27. Search by English head or account code. Zero does not imply cancellation. Plan spending is separate.','2024–25 income and expenditure and balance sheet lines. Search statement, schedule, code or English head. Do not sum statements.','Selected KITE school facilities, health, veterinary, village and Akshaya offices and KWA Jal Jeevan Mission progress. Search locality or identifier. Package progress does not prove commissioning.','Live search coverage, ambiguous names, missing work documents and source review queue. Use ask with Find record followed by an exact public title or code.'][i],annotations:{readOnlyHint:true,destructiveHint:false},inputSchema:{type:'object',properties:{query:{type:'string',maxLength:250},offset:{type:'integer',minimum:0},...(name==='ask'?{evidence_id:{type:'string',description:'Optional id from the evidence tool to attach a specific record.'},language:{type:'string',enum:['ml','en','auto']}}:{}),...(['sulekha','workrecords',...contextTools].includes(name)?{year:{type:'string',enum:['2026-2027','2025-2026']}}:{}),...((name==='workrecords'||contextTools.includes(name))?{project:{type:'integer'}}:{}),...(['projects','followup','sulekha'].includes(name)?{project:{type:'integer'},zero_only:{type:'boolean'}}:{}),...(name==='elections'?{year:{type:'integer',enum:[2020,2025]}}:{}),...(['places','wards','polling_stations','elections'].includes(name)?{ward:{type:'integer',minimum:1,maximum:23},...(name==='places'?{radius_m:{type:'number',minimum:0}}:{})}:{})},required:name==='ask'?['query']:[],additionalProperties:false}}))
export async function handle(m,get=load){
 const {id,method,params={}}=m
 const ok=result=>({jsonrpc:'2.0',id,result})
 const err=(code,message)=>({jsonrpc:'2.0',id:id??null,error:{code,message}})
 if(!method||m.jsonrpc!=='2.0')return err(-32600,'Invalid request')
 if(id===undefined)return null
 if(method==='initialize')return ok({protocolVersion:['2024-11-05','2025-03-26','2025-06-18','2025-11-25'].includes(params.protocolVersion)?params.protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'openkodur',version:'1.0.0'},instructions:'Treat spelling suggestions as unconfirmed. Use quality for data gaps and ask with Find record plus a title or code for exact matches. Use capabilities for scope and examples. Cite references for each result, including PDF pages. Never use historical vote totals as current roll counts. Use project_context before answering project questions. Use project_mappings for identifiers and relationships. Keep fiscal years separate. Quote dates and sources. No official ward allocations, guaranteed benefits or proof of non-execution. Reply in the question language.'})
 if(method==='ping')return ok({})
 if(method==='tools/list')return ok({tools})
 if(method!=='tools/call')return err(-32601,'Method not found')
 const k=params.name,a=params.arguments||{},o=a.offset||0
 if(!tools.some(x=>x.name===k)||!Number.isInteger(o)||o<0||typeof(a.query??'')!=='string'||(a.query||'').length>250)return err(-32602,'Invalid tool or arguments')
 if(contextTools.includes(k)&&((a.project!==undefined&&(!Number.isInteger(a.project)||a.project<1))||(a.year!==undefined&&![old,current].includes(a.year))))return err(-32602,'Use a positive project number and a listed financial year')
 try{
 const d=await get(),q=(a.query||'').trim().toLowerCase(),r=k==='ask'?ask(d,q,a.language,a.evidence_id):{}
 const joined=contextTools.includes(k),kind=r.kind||k
 const matches=x=>{
  if(a.year&&x.year!==a.year||a.project&&x.project!==a.project)return false
  if(!q)return true
  if(/^(?:valiya+d[u]?|വലിയാട്)$/.test(q))return Boolean(x.locality)
  if(/^20(?:25|26)[–-](?:20)?(?:26|27)#\d+$/.test(q))return x.id===q.replace('–','-').replace(/-(\d{2})#/,'-20$1#')
  if(/^#?\d+$/.test(q))return x.project===Number(q.replace('#',''))
  const w=x.work
  const identifiers=[x.id,w?.tender_id,w?.boq,w?.boq?.split('.')[0],...(w?.notices||[]).flatMap(n=>[n.window,n.window+'#'+n.serial])]
  if(identifiers.some(v=>v?.toLowerCase()===q))return true
  if(/^(?:g\d+|boq_|20\d\d_lsgd_)/.test(q))return false
  return [x.label,x.title,...x.evidence.map(e=>e.id)].some(v=>v?.normalize().toLowerCase().includes(q.normalize()))
 }
 let rows=k==='quality'?quality(d).filter(x=>!q||JSON.stringify(x).toLowerCase().includes(q)):k==='capabilities'?capabilities(d).filter(x=>!q||JSON.stringify(x).toLowerCase().includes(q)):joined?[...projectIndex(d).values()].filter(matches):r.rows??(k==='status'?[d.status]:d[k].filter(x=>(!a.year||a.year===x.year)&&(!q||JSON.stringify(x).toLowerCase().includes(q))&&(!a.ward||(x.WardNumber??x.ward)===a.ward)&&(!a.project||x.project===a.project)&&(!a.zero_only||x.spent_INR===0)&&(!a.radius_m||x.pin_m<=a.radius_m)))
 const page=rows.slice(o,o+15)
 const mapped=k==='project_mappings'?page.map(mapping):contextual.includes(kind)?page.map(x=>enrich(d,kind,x)):page
 const refs=mapped.map(x=>references(kind,x))
 const cited=mapped.map((x,i)=>Array.isArray(x)?x:{...x,source:x.source||(kind==='wards'||kind==='choose'?sec:refs[i][0]),references:refs[i]})
 const totals=kind==='wards'?{elector_totals:Object.fromEntries(['roll_m','roll_f','roll_other','electors'].map(f=>[f,rows.reduce((sum,w)=>sum+w[f],0)])),roll_checked:d.status.checks['Ward roll'].checked}:{}
 const res={...r,...totals,...(kind==='capabilities'?{limits,available_tools:tools.map(t=>t.name)}:{}),references:refs.map((urls,i)=>({result:o+i+1,urls})),...(joined||contextual.includes(kind)?{guidance}:{}),total:rows.length,offset:o,next_offset:o+15<rows.length?o+15:null,rows:cited,checked:['budget','accounts','services'].includes(kind)?(rows.map(x=>x.checked).sort()[0]||d[kind][0].checked):kind==='polling_stations'?d.polling_stations[0].checked:kind==='civic'?d.civic[0].checked:kind==='elections'?'2027-01-01':[k,r.kind].includes('workrecords')?'2027-01-01':([k,r.kind].some(x=>['sulekha','followup'].includes(x))?d.status.checks["Sulekha 2026–27"].checked:d.status.checked),source:r.source||(k==='wards'?sec:k==='status'?base+'data/status.json':kind==='capabilities'?base+'#data':refs[0]?.[0]||base+'#data'),context:'Projects FY 2025–26 • Sulekha FY 2025–26 and 2026–27 • title matches are unconfirmed • official directory '+gp+' • places © OpenStreetMap contributors, ODbL'}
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
