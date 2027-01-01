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
assert.equal((await agent.ready).length,12)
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
