import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {names,followupQuery,wardFor,ask} from '../docs/engine.mjs'
import {answerAI,valid} from '../inference.mjs'
import {residentReply,residentQuery} from '../docs/resident.mjs'
const d=Object.fromEntries(names.map(k=>[k,JSON.parse(readFileSync('docs/data/'+k+'.json'))]))
for(const w of d.wards){
 for(const query of ['avide enthellam road pani nadannu?','അവിടെ എന്തൊക്കെ റോഡ് പണി നടന്നു?','which roads were completed there?']){
  const resolved=followupQuery(d,query,[{question:'ward '+w.WardNumber+' ippo ethu sthalam aanu?'}])
  assert.equal(wardFor(d,resolved)?.WardNumber,w.WardNumber,resolved)
  assert.match(resolved,/road projects/)
  assert.deepEqual(ask(d,resolved).rows,ask(d,w.Ward_Name+' road projects').rows)
 }
}
const history=[]
async function check(query,re){
 const resolved=residentQuery(followupQuery(d,query,history))
 const local=residentReply(d,query,resolved,ask(d,resolved,'ml'),'ml')
 const result=await answerAI({query,language:'ml',history},{},async()=>d)
 assert.match(result?.ai,re)
 assert.equal(result.ai,local.ai)
 assert(result.sources[0].urls[0].startsWith('https://'))
 history.push({question:query,lookup:result.sources[0].lookup})
}
await check('ente ummak 64 vayassayi. pension kittan entha cheyyande?',/60 വയസ്സു/)
await check('athinu last date enna?',/അവസാന തീയതി/)
await check('ഞങ്ങളുടെ വീട്ടിനടുത്തുള്ള സ്ട്രീറ്റ് ലൈറ്റ് കത്തുന്നില്ല. ആരോട് പറയണം?',/കോഡൂർ പഞ്ചായത്തിൽ/)
history.length=0
await check('njan valiyad aanu. ente ward number etha?',/വാർഡ് 13/)
await check('memberude number kittumo?',/വാർഡ് 13/)
await check('appo ward 10 ippo ethu sthalam aanu?',/വാർഡ് 10/)
await check('avide enthellam road pani nadannu?',/ഈസ്റ്റ് കോഡൂർ/)
await check('east kodur il ethu road aanu pani kazhinjathu?',/ഉറപ്പിക്കാനായില്ല/)
await check('ithinu completion certificate undo? atho chelavu mathrame ariyoo?',/സർട്ടിഫിക്കറ്റ് ഇവിടെ സ്ഥിരീകരിക്കാനായില്ല/)
for(const claim of ['Completed roads [1]','റോഡുകൾ പൂർത്തിയായി [1]'])assert(!valid(claim,[{kind:'projects'}],claim.startsWith('റ')?'ml':'en'))
console.log('Resident flow passed across 23 wards and nine browser/Worker answer comparisons')
