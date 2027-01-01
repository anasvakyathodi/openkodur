#!/usr/bin/env node
import {opportunities,ask,mentionsWard,quality,names,sec,gp,capabilities,limits,stationURL,plan} from './engine.mjs'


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
 identity:'Use year + project. Without a year, show separate results for reused numbers. title_wards lists current ward names mentioned in titles, never an allocation or proof of location. Valiyad was Ward 10 in 2020 and is now Ward 13. The Palliyalthodi notice specifies Ward 18.',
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
  // Keep every place named by a shared work. These IDs describe title
  // matches only. The legacy locality field carries documented history.
  const places=d.wards.filter(ward=>mentionsWard(ward,x.label+' '+x.title))
  if(places.length)x.title_wards=places.map(w=>w.WardNumber)
  if(x.title_wards?.includes(13)){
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
 return {id:x.id,year:x.year,project:x.project,title:x.title,label:x.label,register:x.work?.register,title_wards:x.title_wards,locality:x.locality,evidence_level:x.evidence_level,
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
  if(x.title_wards)add(sec)
 }
 if(kind==='followup'||kind==='sulekha')add('https://plan.lsgkerala.gov.in/formulation/Public.aspx')
 if(kind==='status'){
  add(base+'data/status.json')
  for(const entry of [...x.opportunities.feeds,...x.opportunities.monitored,...x.opportunities.changes])add(entry.url)
 }
 return [...urls]
}
const tools=['ask','projects','wards','places','benefits','evidence','programmes','status','followup','sulekha','priorities','workrecords',...contextTools,'capabilities','civic','polling_stations','elections','budget','accounts','services','quality'].map((name,i)=>({name,description:['Ask a question in English or Malayalam. Place-name matches are not ward allocations.','2025–26 English project labels. Use project number, zero_only or query.','Current wards. Valiyad was 10, now 13. Electors are not population.','OpenStreetMap places. Radius in metres from Valiyad pin.','Benefit guides. Verify deadlines and intake.','Dated observations and sources.','State, district and local opportunities and links.','Source checks, dated district notices and recruitment, recent unverified updates on agriculture, housing, scholarships, health, microfinance and local announcements.','Trace 80 FY 2025–26 zero entries. Matching titles do not prove carryover.','Official Sulekha project rows. Use year 2026-2027 or 2025-2026.','Independent development proposals for Valiyad and Kodur with supporting evidence.','Tender notices and evidence gaps reviewed 1 Jan 2027. Use project and year. PAC and duration are estimates. Tender-only rows are outside the plan snapshot. Null means unverified.','Start here for a project. Get spending, work notices, linked years, evidence, proposals and gaps. Use project and year, or query by place, tender ID, G window or BOQ.','Look up project keys, register pages, tender items, evidence IDs and cross-year link types. Use project_context to inspect each linked ID.','Start here to discover supported topics, tool names, example questions, sources and limitations in English and Malayalam.','Kodur profile, public office contacts, voter services and civil certificate links.','SEC polling station codes and locations by current ward. No individual assignments.','2025 elected members and 2020 candidate vote summaries. Filter by numeric election year and ward. Historical boundaries differ.','Budget summary and 233 comparative estimates for 2025–26 and 2026–27. Search by English head or account code. Zero does not imply cancellation. Plan spending is separate.','2024–25 income and expenditure and balance sheet lines. Search statement, schedule, code or English head. Do not sum statements.','Selected KITE school facilities, health, veterinary, village and Akshaya offices and KWA Jal Jeevan Mission progress. Search locality or identifier. Package progress does not prove commissioning.','Live search coverage, ambiguous names, missing work documents and source review queue. Use ask with Find record followed by an exact public title or code.'][i],annotations:{readOnlyHint:true,destructiveHint:false},inputSchema:{type:'object',properties:{query:{type:'string',maxLength:250},offset:{type:'integer',minimum:0},...(name==='ask'?{evidence_id:{type:'string',description:'Optional id from the evidence tool to attach a specific record.'},language:{type:'string',enum:['ml','en','auto']}}:{}),...(['sulekha','workrecords',...contextTools].includes(name)?{year:{type:'string',enum:['2026-2027','2025-2026']}}:{}),...((name==='workrecords'||contextTools.includes(name))?{project:{type:'integer'}}:{}),...(['projects','followup','sulekha'].includes(name)?{project:{type:'integer'},zero_only:{type:'boolean'}}:{}),...(name==='elections'?{year:{type:'integer',enum:[2020,2025]}}:{}),...(['places','wards','polling_stations','elections'].includes(name)?{ward:{type:'integer',minimum:1,maximum:23},...(name==='places'?{radius_m:{type:'number',minimum:0}}:{})}:{})},required:name==='ask'?['query']:[],additionalProperties:false}}))
export const revision='2026-07-28'
const legacy=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
const prefix='io.modelcontextprotocol/',versionKey=prefix+'protocolVersion'
const info={name:'openkodur',version:'2.0.0',title:'OpenKodur · കോഡൂർ',websiteUrl:base}
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const validId=x=>typeof x==='string'||Number.isSafeInteger(x)
const instructions='Treat spelling suggestions as unconfirmed. Use quality for data gaps and ask with Find record plus a title or code for exact matches. Use capabilities for scope and examples. Cite references for each result, including PDF pages. Never use historical vote totals as current roll counts. Use project_context before answering project questions. Use project_mappings for identifiers and relationships. Keep fiscal years separate. Quote dates and sources. No official ward allocations, guaranteed benefits or proof of non-execution. Reply in the question language.'
const features={tools:{},resources:{},prompts:{},completions:{}}
const modernFeatures={...features,logging:{},resources:{subscribe:true}}
const lists=['server/discover','tools/list','resources/list','resources/templates/list','prompts/list']
const outputSchema={type:'object',properties:{rows:{type:'array'},total:{type:'integer'},offset:{type:'integer'},next_offset:{type:['integer','null']},references:{type:'array'},source:{type:'string'}},required:['rows','total','offset','next_offset','references','source']}
for(const tool of tools){
 tool.title=tool.name.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase())
 tool.outputSchema=outputSchema
 Object.assign(tool.annotations,{idempotentHint:true,openWorldHint:true})
}
const catalog=names.map(name=>({uri:base+'data/'+name+'.json',name,title:'Kodur · '+name.replaceAll('_',' '),mimeType:'application/json',description:tools.find(t=>t.name===name)?.description}))
const templates=[
 ['ward','wards','ward/{ward}','Ward and elector totals'],
 ['project','project_context','project/{year}/{project}','Project, spending and evidence by fiscal year'],
 ['school','services','school/{school}','School profile by school code']
].map(([name,tool,path,title])=>({name,uriTemplate:'kodur://records/'+path,title,mimeType:'application/json',description:'Read sourced '+tool+' results'}))
const promptDefs=[
 ['ward_brief','Ward brief',['ward'],'Use wards, polling_stations, elections and priorities. Distinguish electoral boundaries and place matches.'],
 ['project_review','Check a project',['year','project'],'Use project_context and followup. Explain the spending, tender events, missing orders and certification gaps.'],
 ['benefit_check','Benefit checklist',['benefit'],'Use benefits. Explain eligibility, documents, application office and deadline uncertainty.'],
 ['grama_sabha','Grama Sabha questions',['ward'],'Use priorities, projects and evidence. Draft three questions with sources and a verifiable next step for each.'],
 ['source_review','Check what changed',[],'Use status and quality. Separate recently discovered documents from verified updates.']
]
const prompts=promptDefs.map(([name,title,fields,description])=>({name,title,description,arguments:[...fields,'language'].map(k=>({name:k,required:k!=='language',description:k==='language'?'English or Malayalam':k}))}))
function choices(d,key,context={}){
 switch(key){
  case 'ward':return d.wards.map(x=>String(x.WardNumber))
  case 'year':return [old,current]
  case 'school':return d.services.map(x=>x.school_code).filter(Boolean)
  case 'project':return [...new Set([...projectIndex(d).values()].filter(x=>!context.year||context.year===x.year).map(x=>String(x.project)))]
  case 'benefit':return d.benefits.flatMap(x=>[x.name,x.ml]).filter(Boolean)
  case 'language':return ['English','Malayalam','en','ml','മലയാളം']
  default:return []
 }
}
function readPublic(d,uri){
 const file=catalog.find(r=>r.uri===uri)
 if(file)return d[file.name]
 const ward=/^kodur:\/\/records\/ward\/([1-9]\d?)$/.exec(uri)
 if(ward){
  const x=d.wards.find(x=>x.WardNumber===+ward[1])
  if(x)return {...x,source:sec,references:references('wards',x)}
 }
 const p=/^kodur:\/\/records\/project\/(2025-2026|2026-2027)\/([1-9]\d{0,4})$/.exec(uri)
 if(p){
  const x=projectIndex(d).get(key(p[1],+p[2]))
  if(x)return {...x,references:references('project_context',x)}
 }
 const school=/^kodur:\/\/records\/school\/(\d{5})$/.exec(uri)
 if(school)return d.services.find(x=>x.school_code===school[1])
}
function invalid(schema,a){
 if(!object(a)||schema.required.some(k=>!Object.hasOwn(a,k)))return true
 return Object.entries(a).some(([k,v])=>{
  const s=schema.properties[k]
  if(!Object.hasOwn(schema.properties,k))return true
  if(v===undefined)return schema.required.includes(k)
  if(s.type==='integer'?!Number.isSafeInteger(v):typeof v!==s.type)return true
  return s.enum&&!s.enum.includes(v)||v<s.minimum||v>s.maximum||v.length>s.maxLength||k==='project'&&v<1
 })
}
const notice=(method,params)=>({jsonrpc:'2.0',method:'notifications/'+method,params})
export const isModern=m=>m?.method==='server/discover'||m?.method==='subscriptions/listen'||m?.params?._meta?.[versionKey]!==undefined
export function checkHTTP(m,h){
 const version=h.get('MCP-Protocol-Version')
 const modern=isModern(m)||h.has('Mcp-Method')||version!=null&&!legacy.includes(version)
 if(!modern||m.id===undefined)return
 const error=(code,message)=>({jsonrpc:'2.0',id:m.id,error:{code,message}})
 const v=m.params?._meta?.[versionKey]
 if(!v&&version===revision)return error(-32602,'Missing request metadata')
 if(version!==v||!version||h.get('Mcp-Method')!==m.method)return error(-32020,'Missing or mismatched protocol version or method header')
 const expected=m.method==='resources/read'?m.params?.uri:['tools/call','prompts/get'].includes(m.method)?m.params?.name:null
 let name=h.get('Mcp-Name')
 if(name?.startsWith('=?base64?')){
  try{
   const encoded=/^=\?base64\?([a-zA-Z0-9+/]+={0,2})\?=$/.exec(name)[1]
   name=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)))
  }catch{return error(-32020,'Invalid name header')}
 }
 if(name!==expected)return error(-32020,'Missing or mismatched name header')
}
export async function handle(m,get=load,stream={}){
 const {id,method,params={}}=m||{}
 const modern=isModern(m),meta=params?._meta||{},version=meta[versionKey]
 const ok=result=>({jsonrpc:'2.0',id,result:modern?{resultType:'complete',_meta:{[prefix+'serverInfo']:info},...(lists.includes(method)||method==='resources/read'?{ttlMs:method==='resources/read'?0:60000,cacheScope:'public'}:{}),...result}:result})
 const err=(code,message,data)=>({jsonrpc:'2.0',id:validId(id)?id:null,error:{code,message,...(data?{data}:{})}})
 const bad=()=>err(-32602,'Invalid parameters')
 if(!object(m)||m.jsonrpc!=='2.0'||typeof method!=='string'||!method||id!==undefined&&!validId(id))return err(-32600,'Invalid request')
 if(id===undefined)return null
 if(!object(params))return bad()
 if(modern){
  if(typeof version!=='string'||!object(meta[prefix+'clientCapabilities']))return bad()
  if(version!==revision)return err(-32022,'Unsupported protocol version',{supported:[revision,...legacy],requested:version})
 }
 if(method==='server/discover')return ok({supportedVersions:[revision,...legacy],capabilities:modernFeatures,instructions})
 if(method==='initialize'&&!modern)return ok({protocolVersion:legacy.includes(params.protocolVersion)?params.protocolVersion:legacy[0],capabilities:features,serverInfo:info,instructions})
 if(method==='ping')return ok({})
 if(lists.includes(method)&&params.cursor!=null)return bad()
 if(method==='tools/list')return ok({tools})
 if(method==='resources/list')return ok({resources:catalog})
 if(method==='resources/templates/list')return ok({resourceTemplates:templates})
 if(method==='prompts/list')return ok({prompts})
 const emit=msg=>{if(!stream.signal?.aborted)stream.send?.(msg)}
 if(method==='subscriptions/listen'){
  const requested=params.notifications?.resourceSubscriptions??[]
  if(!object(params.notifications)||!Array.isArray(requested)||requested.some(u=>typeof u!=='string')||!stream.listen)return bad()
  const uris=[...new Set(requested.filter(u=>catalog.some(r=>r.uri===u)))]
  const _meta={[prefix+'subscriptionId']:id}
  emit(notice('subscriptions/acknowledged',{_meta,notifications:uris.length?{resourceSubscriptions:uris}:{}}))
  try{
   if(uris.length)await stream.listen(uris,async()=>{const d=await get();return uris.map(u=>JSON.stringify(readPublic(d,u)))},uri=>emit(notice('resources/updated',{_meta,uri})))
   return ok({_meta:{..._meta,[prefix+'serverInfo']:info}})
  }catch{return err(-32603,'Subscription interrupted')}
 }
 if(!['tools/call','resources/read','prompts/get','completion/complete'].includes(method))return err(-32601,'Method not found')
 if(validId(meta.progressToken))emit(notice('progress',{progressToken:meta.progressToken,progress:1,total:2,message:'Looking up public records'}))
 if(modern&&['debug','info'].includes(meta[prefix+'logLevel']))emit(notice('message',{level:'info',logger:'openkodur',data:'Reading published records'}))
 try{
  if(method==='resources/read'){
   if(typeof params.uri!=='string')return bad()
   const data=readPublic(await get(),params.uri)
   if(!data)return err(modern?-32602:-32002,'Unknown public resource')
   return ok({contents:[{uri:params.uri,mimeType:'application/json',text:JSON.stringify(data)}]})
  }
  if(method==='prompts/get'){
   const p=prompts.find(x=>x.name===params.name),args=params.arguments??{}
   if(!p||!object(args)||Object.keys(args).some(k=>!p.arguments.some(x=>x.name===k)))return bad()
   const d=await get()
   for(const {name,required} of p.arguments){
    if(!required&&args[name]===undefined)continue
    if(!choices(d,name,args).includes(args[name]))return bad()
   }
   return ok({description:p.description,messages:[{role:'user',content:{type:'text',text:p.description+' Use these parameters '+JSON.stringify(args)+'. Cite every result, give dates and identify gaps. Reply in '+(args.language||'English')+'.'}}]})
  }
  if(method==='completion/complete'){
   const {ref,argument}=params
   if(typeof argument?.name!=='string'||typeof argument.value!=='string')return bad()
   const k=argument.name
   if(ref?.type==='ref/prompt'?!prompts.some(p=>p.name===ref.name&&p.arguments.some(a=>a.name===k)):ref?.type!=='ref/resource'||!templates.some(t=>t.uriTemplate===ref.uri&&t.uriTemplate.includes('{'+k+'}')))return bad()
   const values=choices(await get(),k,params.context?.arguments||{}).filter(v=>v.toLowerCase().startsWith(argument.value.toLowerCase()))
   return ok({completion:{values:values.slice(0,100),total:values.length,hasMore:values.length>100}})
  }
 }catch{return err(-32603,'Public data unavailable')}
 const k=params.name,tool=tools.find(t=>t.name===k)
 if(!tool)return bad()
 let a=params.arguments===undefined?{}:params.arguments
 if(invalid(tool.inputSchema,a))return ok({isError:true,content:[{type:'text',text:'Check the required fields and allowed values for '+k+'.'}]})
 const o=a.offset||0
 try{
 const d=await get()
 if(modern&&k==='project_context'&&a.project&&!a.year&&object(meta[prefix+'clientCapabilities']?.elicitation?.form)&&[old,current].every(year=>projectIndex(d).has(key(year,a.project)))){
  const reply=params.inputResponses?.year
  if(!reply)return ok({resultType:'input_required',inputRequests:{year:{method:'elicitation/create',params:{mode:'form',message:'Which financial year? ഏത് സാമ്പത്തിക വർഷം?',requestedSchema:{type:'object',properties:{year:{type:'string',enum:[old,current]}},required:['year']}}}}})
  if(reply.action==='accept'&&[old,current].includes(reply.content?.year))a={...a,year:reply.content.year}
  else if(!['decline','cancel'].includes(reply.action))return bad()
 }
 const q=(a.query||'').trim().toLowerCase(),r=k==='ask'?ask(d,q,a.language,a.evidence_id):{}
 const joined=contextTools.includes(k),kind=r.kind||k
 const placeFilter=q&&d.wards.find(w=>[w.Ward_Name.toLowerCase(),w.WardMal,'ward '+w.WardNumber,'വാർഡ് '+w.WardNumber].includes(q))
 const matches=x=>{
  if(a.year&&x.year!==a.year||a.project&&x.project!==a.project)return false
  if(!q)return true
  if(placeFilter)return x.title_wards?.includes(placeFilter.WardNumber)
  if(/^20(?:25|26)[–-](?:20)?(?:26|27)#\d+$/.test(q))return x.id===q.replace('–','-').replace(/-(\d{2})#/,'-20$1#')
  if(/^#?\d+$/.test(q))return x.project===Number(q.replace('#',''))
  const w=x.work
  const identifiers=[x.id,w?.tender_id,w?.boq,w?.boq?.split('.')[0],...(w?.notices||[]).flatMap(n=>[n.window,n.window+'#'+n.serial])]
  if(identifiers.some(v=>v?.toLowerCase()===q))return true
  if(/^(?:g\d+|boq_|20\d\d_lsgd_)/.test(q))return false
  return [x.label,x.title,...x.evidence.map(e=>e.id)].some(v=>v?.normalize().toLowerCase().includes(q.normalize()))
 }
 let rows=k==='quality'?quality(d).filter(x=>!q||JSON.stringify(x).toLowerCase().includes(q)):k==='capabilities'?capabilities(d).filter(x=>!q||JSON.stringify(x).toLowerCase().includes(q)):joined?[...projectIndex(d).values()].filter(matches):r.rows??(k==='status'?[{...d.status,watch:undefined,opportunities:opportunities(d.status)}]:d[k].filter(x=>(!a.year||a.year===x.year)&&(!q||(placeFilter&&['projects','sulekha','workrecords','followup'].includes(k)?mentionsWard(placeFilter,[x.title,x.short_label,x.title_ml].join(' ')):JSON.stringify(x).toLowerCase().includes(q)))&&(!a.ward||(x.WardNumber??x.ward)===a.ward)&&(!a.project||x.project===a.project)&&(!a.zero_only||x.spent_INR===0)&&(!a.radius_m||x.pin_m<=a.radius_m)))
 const page=rows.slice(o,o+15)
 const mapped=k==='project_mappings'?page.map(mapping):contextual.includes(kind)?page.map(x=>enrich(d,kind,x)):page
 const refs=mapped.map(x=>references(kind,x))
 const cited=mapped.map((x,i)=>Array.isArray(x)?x:{...x,source:x.source||(kind==='wards'||kind==='choose'?sec:refs[i][0]),references:refs[i]})
 const totals=kind==='wards'?{elector_totals:Object.fromEntries(['roll_m','roll_f','roll_other','electors'].map(f=>[f,rows.reduce((sum,w)=>sum+w[f],0)])),roll_checked:d.status.checks['Ward roll'].checked}:{}
 const res={...r,...totals,...(kind==='capabilities'?{limits,available_tools:tools.map(t=>t.name)}:{}),references:refs.map((urls,i)=>({result:o+i+1,urls})),...(joined||contextual.includes(kind)?{guidance}:{}),total:rows.length,offset:o,next_offset:o+15<rows.length?o+15:null,rows:cited,checked:['budget','accounts','services'].includes(kind)?(rows.map(x=>x.checked).sort()[0]||d[kind][0].checked):kind==='polling_stations'?d.polling_stations[0].checked:kind==='civic'?d.civic[0].checked:kind==='elections'?'2027-01-01':[k,r.kind].includes('workrecords')?'2027-01-01':([k,r.kind].some(x=>['sulekha','followup'].includes(x))?d.status.checks["Sulekha 2026–27"].checked:d.status.checked),source:r.source||(k==='wards'?sec:k==='status'?base+'data/status.json':kind==='capabilities'?base+'#data':refs[0]?.[0]||base+'#data'),context:'Projects FY 2025–26 • Sulekha FY 2025–26 and 2026–27 • title matches are unconfirmed • official directory '+gp+' • places © OpenStreetMap contributors, ODbL'}
 const content=[{type:'text',text:JSON.stringify(res)}]
 const resource=catalog.find(x=>x.name===kind)
 if(modern&&resource)content.push({type:'resource_link',...resource})
 if(validId(meta.progressToken))emit(notice('progress',{progressToken:meta.progressToken,progress:2,total:2,message:'Records ready'}))
 return ok({content,structuredContent:res})
 }catch(e){console.error(e.cause?.message||e.message);return ok({isError:true,content:[{type:'text',text:'Could not read the published records. Retry later.'}]})}
}
// Watch published datasets only. The caller owns cancellation and the response stream.
export function channel(send,signal,interval=300000){
 return {send,signal,async listen(uris,snapshot,changed){
  let prior=await snapshot()
  while(!signal.aborted){
   await new Promise(resolve=>{
    function done(){clearTimeout(timer);signal.removeEventListener('abort',done);resolve()}
    const timer=setTimeout(done,interval)
    signal.addEventListener('abort',done,{once:true})
   })
   if(signal.aborted)return
   const next=await snapshot()
   for(let i=0;i<uris.length;i++)if(next[i]!==prior[i])changed(uris[i])
   prior=next
  }
 }}
}
if(typeof process!=='undefined'&&process.argv?.[1]&&/openkodur(?:\.mjs)?$/.test(process.argv[1])){
 const {createInterface}=await import('node:readline')
 const active=new Map(),send=r=>console.log(JSON.stringify(r))
 for await(const line of createInterface({input:process.stdin})){
  let message
  try{message=JSON.parse(line)}catch{send({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}});continue}
  if(message?.method==='notifications/cancelled'&&message.id===undefined){active.get(message.params?.requestId)?.abort();continue}
  const ctrl=new AbortController(),id=message?.id
  if(validId(id))active.set(id,ctrl)
  handle(message,load,channel(send,ctrl.signal)).then(reply=>{
   if(reply&&!ctrl.signal.aborted)send(reply)
  }).catch(()=>{if(validId(id)&&!ctrl.signal.aborted)send({jsonrpc:'2.0',id,error:{code:-32603,message:'Request failed'}})})
   .finally(()=>{if(active.get(id)===ctrl)active.delete(id)})
 }
 for(const ctrl of active.values())ctrl.abort()
}
