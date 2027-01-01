import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {opportunities,names,followupQuery,wardFor,ask} from '../docs/engine.mjs'
import {answerAI,valid} from '../inference.mjs'
const d=Object.fromEntries(names.map(k=>[k,JSON.parse(readFileSync('docs/data/'+k+'.json'))]))
for(const w of d.wards){
 for(const query of ['avide enthellam road pani nadannu?','അവിടെ എന്തൊക്കെ റോഡ് പണി നടന്നു?','which roads were completed there?']){
  const resolved=followupQuery(d,query,[{question:'ward '+w.WardNumber+' ippo ethu sthalam aanu?'}])
  assert.equal(wardFor(d,resolved)?.WardNumber,w.WardNumber)
  assert.deepEqual(ask(d,resolved).rows,ask(d,w.Ward_Name+' road projects').rows)
 }
}
const midnight=Date.parse('2027-06-01T00:00:00+05:30')
const feed={checked:new Date(midnight-60000).toISOString(),documents:[
 {starts:'2027-05-31',expires:'2027-05-31'},
 {starts:'2027-06-01',expires:'2027-06-01'},
 {starts:'2027-06-02',expires:'2027-06-03'}]}
const listing=(now,extra={})=>opportunities({checks:{'District jobs':{...feed,...extra},'Kodur tenders':feed}},now).listings
assert.deepEqual(listing(midnight).map(x=>x.expires),['2027-06-01'])
assert.equal(listing(midnight-1)[0].expires,'2027-05-31')
assert.equal(listing(midnight,{error:'unavailable'}).length,0)
assert.equal(listing(midnight+36*3600000).length,0)
const watch={checked:new Date(midnight).toISOString(),items:[{id:'old',first_seen:null},{id:'new',first_seen:new Date(midnight).toISOString()}]}
assert.deepEqual(opportunities({checks:{},watch:{sample:watch}},midnight).changes.map(x=>x.id),['new'])
assert.equal(opportunities({checks:{},watch:{sample:{...watch,error:'failed'}}},midnight).changes.length,0)
const original=globalThis.fetch
const seen=[]
let steps
const tool=(name,args)=>({name,arguments:args})
const ward=n=>tool('wards',{ward:n})
const run=(query,sequence,history=[])=>{
 steps=sequence
 return answerAI({query,history},{NVIDIA_API_KEY:'mock'},async()=>d)
}
try{
 globalThis.fetch=async(u,o)=>{
  seen.push(JSON.parse(JSON.parse(o.body).messages[1].content))
  let content=steps.shift()||'NONE'
  if(typeof content!=='string')content=JSON.stringify(content)
  return Response.json({choices:[{message:{content}}]})
 }
 const first=seen.length
 const school=await run('GMUP Chemmankadavu classroom count?',['32 classrooms [1]'])
 assert.equal(school.sources[0].tool,'services')
 const follow=await run('how many are smart?',['10 [1]'],[{question:'classroom count?',lookups:[school.sources[0].lookup]}])
 assert.equal(follow.sources[0].tool,'services')
 assert.equal(seen.length-first,2)
 const retained=[{question:'classroom count?',lookups:[school.sources[0].lookup]}]
 const retried=await run('other facilities?', [{calls:[tool('services',{query:'nonexistent_000xxx'})]},'32 classrooms [1]'],retained)
 assert.equal(retried.sources[0].tool,'services')
 const budget=await run('athinu ethra budget ittu?', ['Planned amount [1]'],[{question:'project detail',lookups:[tool('project_context',{project:96,year:'2025-2026'})]}])
 assert.equal(budget.sources[0].tool,'project_context')
 assert.equal(seen.at(-1).evidence[0].records[0].ledger.planned_budget_INR,2217600)
 const observation='veedinte munnil kuzhiyundu'
 const propose={type:'complaint',place:'',issue:'unverified paraphrase',request:'unverified extras'}
 steps=[{calls:[tool('prepare_document',propose)]}]
 const draft=await answerAI({language:'ml',query:observation},{NVIDIA_API_KEY:'mock'},async()=>d)
 assert.equal(draft.actions[0].issue,observation)
 assert.equal(draft.actions[0].request,'')
 const recovered=await run('what budget?', ['Planned amount [1]'],[{question:'2025-26 project 96'}])
 assert.equal(recovered.sources[0].tool,'project_context')
 steps=[{calls:[tool('prepare_document',{...propose,mode:'new'})]}]
 const updated=await answerAI({language:'ml',query:'innale muthal',history:[{question:observation,draft:draft.actions[0]}]},{NVIDIA_API_KEY:'mock'},async()=>d)
 assert.equal(updated.actions[0].issue,observation+'\ninnale muthal')
 const notice=await run('egrantz scholarship notices?',['Check the official notice board [1]'])
 assert.equal(notice.sources[0].tool,'status')
 assert.equal(notice.sources[0].contacts[0].label,'e-Grantz')
 const history=[{question:'Ottathara and Cheloor voters?',lookups:[ward(17),ward(12)]}]
 for(const [operation,expected] of [['sum',1715],['difference',171],['average',857.5],['percent',122.15]]){
  const answer=await run('calculate it',[{calls:[ward(17),ward(12)]},{calls:[tool('calculate',{operation,groups:[1,2],field:'roll_f'})]},expected+' [3]'],history)
  assert.equal(seen.at(-1).evidence[2].records[0].result,expected)
  assert.equal(answer.sources[2].tool,'calculate')
  assert.equal(seen.at(-1).history[0].lookups.length,2)
 }
 const joined=await run('add both',[{task:'Combined male voters',calls:[tool('calculate',{operation:'sum',field:'roll_m',wards:[5,18]})]},'1454 [3]'])
 assert.equal(joined.calculations[0].result,1454)
 assert.deepEqual(joined.tools,['wards','wards','calculate'])
 assert.equal(joined.task,'Combined male voters')
 const implicit=await run('Palakkal too',[{operation:'sum',calls:[]},'1454 [3]'],[{question:'Male voters in Ummathur'}])
 assert.equal(implicit.calculations[0].result,1454)
 assert.equal(implicit.calculations.length,1)
 for(const [field,wards] of [['electors',[5,18]],['roll_m',[5,12]]]){
  const invalid=await run('add both',[{calls:[tool('calculate',{operation:'sum',field,wards})]}],[{question:'male voters in Ummathur and Palakkal'}])
  assert.equal(invalid,null)
 }
 for(const type of ['application','complaint','records']){
  const doc={type,place:'Ward 3',issue:'Test issue',request:'Please review'}
  const r=await run('draft for Ward 3',[{calls:[tool('prepare_document',doc)]}])
  assert.deepEqual(r.actions,[doc])
  const more=await run('add this',[{calls:[tool('prepare_document',{type,mode:'append',issue:'Extra detail'})]}],[{question:'first',draft:doc}])
  assert.equal(more.actions[0].place,doc.place)
  assert.equal(more.actions[0].issue,'Test issue\nExtra detail')
  assert.equal(more.actions[0].request,doc.request)
  assert.equal(await run('draft',[{calls:[tool('prepare_document',{...doc,request:'https://example.org'})]}]),null)
 }
 for(const query of ['ente ummak 64 vayassayi. pension kittan entha cheyyande?','streetlight broken','Valiyad projects','hi']){
  const r=await run(query,[{clarify:'Which locality?'}])
  assert.equal(r.ai,'Which locality?')
  assert.equal(seen.at(-1).question,query)
 }
 assert.equal(await run('unknown',[{calls:[tool('send_email',{})]}]),null)
 for(const claim of ['Completed roads [1]','റോഡുകൾ പൂർത്തിയായി [1]'])assert(!valid(claim,[{kind:'projects'}],claim.startsWith('റ')?'ml':'en'))
 console.log('Offline ward scoping, model control, action safety, memory and verified arithmetic passed')
}finally{globalThis.fetch=original}
