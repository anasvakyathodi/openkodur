import {ask,names} from '../docs/engine.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const D=Object.fromEntries(names.map(n=>[n,JSON.parse(fs.readFileSync('docs/data/'+n+'.json'))]))
const test=(a,b,n)=>{let r=ask(D,a),s=ask(D,b);assert.equal(r.kind,s.kind,a);assert.deepEqual(r.rows,s.rows,a);if(n!=null)assert.equal(r.rows.length,n,a)}
for(let x of D.wards){
 test(x.Ward_Name+' voters',x.WardMal+' വോട്ടർമാർ',1)
 test(x.Ward_Name+' projects',x.WardMal+' പദ്ധതികൾ')
}
test('Valiyad road projects','വലിയാട്ടിലെ റോഡ് പദ്ധതികൾ',10)
test('Projects with zero spending','ചെലവ് രേഖപ്പെടുത്താത്ത പദ്ധതികൾ',80)
test('Ward 10','വാർഡ് 10',2)
test('Widow pension documents','വിധവാ പെൻഷൻ രേഖകൾ',1)
test('Valiyad zero spending','വലിയാട് ചെലവ് പൂജ്യം',2)
test('Project 145','പദ്ധതി 145',1)
test('District schemes','ജില്ലാ പദ്ധതികൾ',10)
assert.equal(ask(D,'My ward projects').rows.length,0)
assert.equal(ask(D,'2026-27 projects').kind,'sulekha')
assert.equal(D.projects.length,295)
assert.equal(new Set(D.projects.map(r=>r.project)).size,295)
test('How many wards','എത്ര വാർഡുകൾ',23)
test('Who is president','പ്രസിഡന്റ് ആരാണ്',1)
test('School near Valiyad','വലിയാട് സമീപം സ്കൂൾ',2)
test('district plans','ജില്ലാ പദ്ധതി',10)
test('Budget','ബജറ്റ്',1)
test('Why zero expenses?','ചെലവ് പൂജ്യം എന്തുകൊണ്ട്?',80)
test('Valiyad why zero expenses?','വലിയാട് ചെലവ് പൂജ്യം എന്തുകൊണ്ട്?',2)
console.log('60 paired Malayalam and English questions passed')
import {connect} from '../docs/agent.mjs'
const agent=connect(D)
assert.equal((await agent.ready).length,22)
assert.equal(D.followup.length,80)
assert.equal(D.sulekha.filter(x=>x.year==='2025-2026').length,299)
assert(D.sulekha.filter(x=>x.year==='2026-2027').length>=233)
assert.equal(D.followup.filter(x=>x.comparison==='Exact title').length,50)
for(const x of D.followup){
 const before=D.sulekha.find(y=>y.year==='2025-2026'&&y.project===x.project)
 assert.equal(before.spent_INR,0)
 assert.equal(before.outlay_INR,x.outlay_INR)
 for(const m of x.matches)assert.deepEqual(m,D.sulekha.find(y=>y.year==='2026-2027'&&y.project===m.project))
}
for(const q of ['enthokke option aan vayassaayark ullath','വയോജനങ്ങൾക്ക് എന്തൊക്കെ ആനുകൂല്യങ്ങൾ','options for senior citizens']){
 const r=await agent.answer(q,'auto')
 assert.equal(r.rows.length,4)
 assert.deepEqual(r.rows.slice(2).map(x=>x.plan.project),[133,149])
}
assert.deepEqual((await agent.answer('Valiyad carry over','en')).rows.map(x=>x.matches[0].project),[207,220])
assert.equal((await agent.answer('Project 145','en')).rows[0].trace.matches[0].project,207)
assert.equal((await agent.answer('why zero expenses?','en')).rows.length,80)
console.log('MCP, Manglish, pagination and project comparisons passed')
test('Valiyad development priorities','വലിയാട് മുൻഗണനകൾ',4)
assert.equal((await agent.call('priorities',{})).rows.length,8)
assert.equal((await agent.answer('Kodur voters','en')).rows.length,23)
import {valid} from '../inference.mjs'
import worker from '../worker.mjs'
const records=[{electors:1761}]
assert(valid('1,761 electors [1]',records,'en'))
for(const s of ['2000 [1]','1761','1761 [2]','1761 [1] https://example.org','1761 以上 [1]'])assert(!valid(s,records,'en'))
const req=origin=>new Request('https://openkodur.example/ask',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:'{"query":"Valiyad"}'})
assert.equal((await worker.fetch(req('https://other.example'))).status,403)
assert.equal((await worker.fetch(req('https://openkodur.example'))).status,503)
assert.equal((await worker.fetch(req('https://openkodur.example'),{NVIDIA_API_KEY:'test',AI_LIMIT:{limit:()=>({success:false})}})).status,429)
console.log('AI evidence and endpoint checks passed')
assert.equal(new Set(D.evidence.map(x=>x.id)).size,D.evidence.length)
for(const x of D.evidence){
 const answer=await agent.answer('What should I check next?','en',x.id)
 assert.equal(answer.record.source,x.source)
 assert(answer.note.includes(x.follow_up))
}
const road=await agent.answer('What is the difference?','en','shared-roads')
assert.deepEqual(road.rows.map(x=>x.project),[246,275,242])
assert(road.note.includes('₹39,148'))
assert.equal((await agent.answer('How to file a complaint?','en','shared-roads')).rows[0][5],'https://ksmart.lsgkerala.gov.in/')
for(const p of D.projects){
 assert(p.officer&&p.report_date)
 for(const k of ['outlay_INR','spent_INR'])assert.equal(p.funds.reduce((s,f)=>s+f[k],0),p[k])
}
assert.equal(ask(D,'new documents').rows.length,D.status.history.length)

const works=await agent.call('workrecords',{year:'2025-2026',project:145})
assert.equal(works.rows[0].notices[0].estimate_PAC_INR,423709)
assert.equal((await agent.answer('2026-27 #251 ടെൻഡർ','ml')).rows[0].notices[0].estimate_PAC_INR,33252)
assert.equal((await agent.answer('work order #323 2025-26','en')).rows[0].notices[0].allowed_days,330)
assert.equal(new Set(D.workrecords.map(x=>x.year+'/'+x.project)).size,D.workrecords.length)
for(const x of D.workrecords)for(const n of x.notices){
 assert(n.source.startsWith('https://tender.lsgkerala.gov.in/pages/fileopen.php?'))
 assert(n.allowed_days>0&&n.estimate_PAC_INR>0&&n.serial>0)
}

const project=async(project,year)=>(await agent.call('project_context',{project,year})).rows
const [road25,other26]=await project(145)
assert.equal(road25.id,'2025-2026#145')
assert.equal(road25.ledger.spent_INR,0)
assert.equal(road25.work.notices[0].estimate_PAC_INR,423709)
assert.equal(road25.evidence[0].id,'puliyattukulam')
assert.equal(road25.links[0].id,'2026-2027#207')
assert.equal(road25.links[0].carryover,'unconfirmed')
assert.equal(other26.ledger,null)
assert.equal(other26.work.notices.length,0)
assert.equal((await project(207,'2026-2027'))[0].links[0].related_notices[0].window,'G265307')
assert.equal((await project(108,'2026-2027'))[0].sulekha,null)
assert.equal((await agent.answer('2026-27 #108 status','en')).rows[0].project_context.evidence[0].id,'arakkalpadi-tender')
assert.equal((await agent.answer('G265307','en')).rows.length,4)
assert.equal((await agent.answer('2026_LSGD_883008_1','en')).rows[0].project,251)
assert.equal((await agent.answer('BOQ_1503411.xls','en')).rows[0].project,251)
assert.equal((await agent.answer('പദ്ധതി 145 ടെൻഡർ','ml')).rows.length,2)
assert.equal((await agent.answer('2025-2026#145 tender','en')).rows.length,1)
assert.equal((await agent.answer('2025-26 #323','en')).rows[0].project_context.links[0].id,'2026-2027#220')
const noticesByNumber=await agent.answer('Ward 13 tenders','en')
assert(noticesByNumber.rows.length>0)
assert.deepEqual(noticesByNumber.rows,(await agent.answer('Valiyad tenders','en')).rows)
assert.match(noticesByNumber.note,/titles only/)
assert.equal((await agent.answer('details','en','ambalapparamb')).rows[0].project_context[0].project,251)
const crosswalk=(await agent.call('project_mappings',{})).rows
assert.deepEqual(crosswalk.map(({references,source,...x})=>x),JSON.parse(fs.readFileSync('docs/data/project-mappings.json')).rows)
const keyed=new Map(crosswalk.map(x=>[x.id,x]))
assert.equal(keyed.size,crosswalk.length)
for(const x of crosswalk)for(const l of x.links){
 assert(keyed.get(l.id).links.some(y=>y.id===x.id&&y.basis===l.basis))
 assert.equal(l.carryover,'unconfirmed')
}
assert(keyed.get('2026-2027#249').links.some(l=>l.id==='2025-2026#291'&&l.basis==='shared_tender_item'))
console.log('Project identity, reverse links, evidence and MCP mapping export passed')
assert.equal((await agent.call('project_context',{query:'G265307#1'})).rows[0].project,145)
assert.equal((await agent.call('project_context',{query:'2026–27#109'})).rows[0].locality.notice_ward,18)
assert.equal((await agent.call('project_context',{query:'BOQ_1503411.xls'})).rows[0].project,251)
for(const query of ['Valiyad','വലിയാട്']){
 const hits=await agent.call('project_mappings',{query})
 assert.equal(hits.total,crosswalk.filter(x=>x.locality).length)
}
assert.equal((await project(145,'2025-2026'))[0].work.notices[0].scheduled_opening,'2025-10-28')
assert.equal((await project(251,'2026-2027'))[0].work.notices[0].opening_time,null)

const scope=await agent.call('capabilities',{})
assert.deepEqual(scope.available_tools,await agent.ready)
assert.equal(scope.rows.length,16)
for(const entry of scope.rows){
 for(const q of [entry.info,entry.info_ml]){
  const r=await agent.answer(q,'auto')
  assert(r.rows.length&&r.references.length&&r.references.every(x=>x.urls.length),q)
 }
}
for(const q of ['what all data do u have','what all info can it give','what can you do?','എന്തൊക്കെ വിവരങ്ങൾ ലഭിക്കും?','enthokke info kittum'])assert.equal((await agent.answer(q,'auto')).kind,'capabilities',q)
for(const tool of await agent.ready){
 const r=await agent.call(tool,tool==='ask'?{query:'Valiyad voters'}:{})
 for(const x of r.rows){
  if(Array.isArray(x))assert.match(x[5],/^https:\/\//)
  else assert(x.references?.length&&x.source?.startsWith('https://'),tool+' '+JSON.stringify(x).slice(0,80))
 }
}
const past=(await agent.answer('2020 Ward 10 election results','en')).rows[0]
assert.equal(past.name,'VALIYAD')
assert.equal(past.candidate_vote_sum,1405)
assert.equal(past.margin,607)
assert.equal(past.references.length,2)
assert.equal((await agent.answer('2025 Ward 10 election results','en')).rows[0].name,'East Kodur')
assert.equal((await agent.answer('2020 Ward 10 voters','en')).rows.length,0)
assert.equal((await agent.call('polling_stations',{ward:13})).rows.length,2)
assert.equal((await agent.call('elections',{year:2020})).rows.length,19)
assert.equal((await agent.call('elections',{year:2025})).rows.length,23)
assert.equal((await agent.call('wards',{})).elector_totals.electors,D.wards.reduce((a,x)=>a+x.electors,0))
console.log('All tool results have references. Bilingual capability examples and electoral records passed.')

const budgetRows=(await agent.call('budget',{})).rows
assert.equal(budgetRows.length,234)
for(const [section,sum] of Object.entries({'revenue receipts':120107500,'capital receipts':128900000,'revenue expenditure':117997500,'capital expenditure':4845000})){
 assert.equal(budgetRows.filter(x=>x.section===section).reduce((n,x)=>n+x.budget_2026_27_INR,0),sum)
}
assert.equal((await agent.answer('വസ്തുനികുതി ബജറ്റ്','ml')).rows[0].budget_2026_27_INR,8500000)
assert.equal((await agent.answer('Valiyad school facilities','en')).rows[0].udise,'32051400516')
assert.equal((await agent.answer('JJM progress','en')).rows.length,4)
assert.equal((await agent.call('accounts',{query:'Cash and Bank'})).rows[0].amount_INR,63821188)

// Every new title becomes a retrieval regression case on the next publication.
const {publicIndex}=await import('../docs/engine.mjs')
const learned=publicIndex(D)
for(const [key,entries] of learned){
 const match=ask(D,'Find record '+key)
 assert.equal(match.rows.length,entries.length,key)
 for(const [i,{kind,x}] of entries.entries()){
  if(match.kind==='programmes')assert.equal(match.rows[i][5],x.source,key)
  else{
   assert.equal(match.kind,kind,key)
   assert.equal(match.rows[i],x,key)
  }
 }
}
const updated={...D,services:[...D.services,{name:'Example Civic Desk',ml:'മാതൃകാ കേന്ദ്രം',source:'https://example.org/',id:'demo'}]}
assert.equal(ask(updated,'Example Civic Desk').rows.at(0)?.id,'demo')
assert.equal(ask(updated,'മാതൃകാ കേന്ദ്രം').rows.at(0)?.id,'demo')
assert.equal(ask(D,'Find record Example Civic Desk').rows.length,0)
assert.equal(ask(D,'Find record 1100102').rows.length,0)
const typo=await agent.answer('Birth certifcate','en')
assert.equal(typo.kind,'suggestions')
assert.equal((await agent.answer(typo.rows[0].info,'en')).rows[0].name,'Birth certificate')
assert.equal((await agent.call('quality',{})).rows[0].count,learned.size)
console.log(learned.size+' public labels passed source and ambiguity checks')
