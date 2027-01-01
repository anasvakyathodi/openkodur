import {names,ask,followupQuery,simpleList,mentionsWard,wardFor} from '../docs/engine.mjs'
import {connect} from '../docs/agent.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const d=Object.fromEntries(names.map(k=>[k,JSON.parse(readFileSync('docs/data/'+k+'.json'))]))
const client=connect(d)
const ids=rows=>rows.map(x=>x.project)
const turns=question=>[{question}]
const next=(a,b)=>followupQuery(d,b,turns(a))
for(const w of d.wards){
 const n=w.WardNumber,name=w.Ward_Name,number='ward '+n
 const q=number+' projects'
 const ledger=d.projects.filter(x=>new RegExp('\\b'+name+'\\b','i').test(x.short_label))
 for(const query of [q,name+' projects',w.WardMal+' പദ്ധതികൾ','വാർഡ് '+n+' പദ്ധതികൾ',name+' il enthokke projects vannu?']){
  const r=ask(d,query)
  assert.deepEqual(ids(r.rows),ids(ledger),query)
  if(!ledger.length)assert(r.unmatched,query)
 }
 assert(simpleList(d,q))
 const year=next(q,'2026-27 il entha?')
 const plan=ask(d,year)
 assert.deepEqual(ids(plan.rows),ids(d.sulekha.filter(x=>x.year==='2026-2027'&&mentionsWard(w,x.title))),year)
 for(const query of [number+' 2026-27 projects','2026-27 '+number+' projects',w.WardMal+' പദ്ധതികൾ 2026-27'])assert.deepEqual(ids(ask(d,query).rows),ids(plan.rows),query)
 const zero=next(q,'athil ethokke zero aanu?')
 assert.deepEqual(ids(ask(d,zero).rows),ids(ledger.filter(x=>!x.spent_INR)),zero)
 assert.deepEqual(ids(ask(d,next(year,'athil road undo?')).rows),ids(plan.rows.filter(x=>x.title.includes('റോഡ'))),year+' roads')
 const other=next('ward '+(n%23+1)+' projects','what about '+number+'?')
 assert.deepEqual(ids(ask(d,other).rows),ids(ledger),other)
 const vote=next(number+' voters','athil pennungal ethra?')
 assert.equal(ask(d,vote).rows[0]?.WardNumber,n,vote)
 assert.equal(ask(d,next(q,'booths?')).rows[0]?.ward,n,number)
 assert.equal(wardFor(d,next(q,'വോട്ടർമാർ'))?.WardNumber,n)
 for(const [tool,query] of [['projects',number],['sulekha',name],['project_mappings',w.WardMal]]){
  const r=await client.call(tool,{query,...(tool==='sulekha'?{year:'2026-2027'}:{})})
  if(tool==='project_mappings')assert(r.rows.every(x=>x.title_wards.includes(n)))
  else assert.deepEqual(ids(r.rows),ids(tool==='projects'?ledger:plan.rows),tool+' '+query)
 }
}
assert.equal(ask(d,'ward 555 projects').rows.length,0)
assert.equal(next('ward 5 projects','what documents for widow pension?'),'what documents for widow pension?')
assert.equal(next('ward 5 voters','panchayat voters'),'panchayat voters')
console.log('23 wards passed names, numbers, Malayalam, Manglish, year, zero, switch, voters, booths and MCP filters')
const history=[]
for(const [question,kind,ward] of [
 ['ward 22 projects','projects',22],
 ['athil ettavum kooduthal paisa ethina?','projects',22],
 ['how much spent?','projects',22],
 ['how many voters?','wards',22],
 ['athil pennungal ethra?','wards',22],
 ['what about ward 5?','wards',5],
 ['booths?','polling_stations',5],
 ['projects','projects',5],
 ['2026-27 il?','sulekha',5],
 ['what about East Kodur?','sulekha',10]
]){
 const query=followupQuery(d,question,history.slice(-5))
 assert.equal(wardFor(d,query)?.WardNumber,ward,question)
 const r=await client.answer(query,'ml')
 assert.equal(r.kind,kind,query)
 history.push({question,context:query+' · '+kind})
}
