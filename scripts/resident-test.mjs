import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {names,followupQuery,wardFor,ask} from '../docs/engine.mjs'
import {answerAI,valid} from '../inference.mjs'
const d=Object.fromEntries(names.map(k=>[k,JSON.parse(readFileSync('docs/data/'+k+'.json'))]))
for(const w of d.wards){
 for(const query of ['avide enthellam road pani nadannu?','അവിടെ എന്തൊക്കെ റോഡ് പണി നടന്നു?','which roads were completed there?']){
  const resolved=followupQuery(d,query,[{question:'ward '+w.WardNumber+' ippo ethu sthalam aanu?'}])
  assert.equal(wardFor(d,resolved)?.WardNumber,w.WardNumber)
  assert.deepEqual(ask(d,resolved).rows,ask(d,w.Ward_Name+' road projects').rows)
 }
}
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
  const r=await run('draft',[{calls:[tool('prepare_document',doc)]}])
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
