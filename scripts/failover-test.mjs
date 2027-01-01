// Run the actual Worker and MCP handler. Only provider HTTP responses are simulated.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import worker from '../worker.mjs'
import {names} from '../docs/engine.mjs'
const records=Object.fromEntries(names.map(n=>[n,JSON.parse(readFileSync('docs/data/'+n+'.json'))]))
const env=()=>({GROQ_API_KEY:'test-g',NVIDIA_API_KEY:'test-n',localLoad:async()=>records,AI_LIMIT:{limit:()=>({success:true})}})
const original=globalThis.fetch,clock=Date.now
const plan=JSON.stringify({calls:[{name:'wards',arguments:{ward:22}}]})
const history=[{question:'West Kodur voters',context:'WEST KODUR voters',lookup:{name:'wards',arguments:{ward:22}},answer:'1412 electors [1]'}]
const question={query:'athil pennungal ethra?',language:'ml',history}
const reply='725 സ്ത്രീ വോട്ടർമാർ [1]'
const request=(e,m)=>worker.fetch(new Request('https://example.org/ask',{method:'POST',headers:{Origin:'https://example.org','Content-Type':'application/json'},body:JSON.stringify(m)}),e)
let now=clock(),calls=[],steps=[]
function setup(...responses){calls=[];steps=responses}
try{
 Date.now=()=>now
 globalThis.fetch=async(url,init)=>{
  const groq=url.startsWith('https://api.groq.com/')
  const {model,messages}=JSON.parse(init.body)
  assert.equal(init.headers.Authorization,groq?'Bearer test-g':'Bearer test-n')
  assert.equal(model,groq?'openai/gpt-oss-120b':'qwen/qwen4-35b-a3b')
  calls.push({provider:groq?'g':'n',messages,user:JSON.parse(messages[1].content)})
  const v=steps.shift()
  if(typeof v==='number')return new Response(null,{status:v,headers:{'Retry-After':'12'}})
  return Response.json({choices:[{message:{content:v}}]})
 }
 const route=()=>calls.map(x=>x.provider).join('')
 const e=env()
 setup(plan,429,reply)
 const switched=await (await request(e,question)).json()
 assert.equal(route(),'ggn')
 assert.deepEqual(calls[1].messages,calls[2].messages)
 assert.deepEqual(calls[1].user.history[0].question,history[0].question)
 assert.equal(calls[2].user.evidence[0].records[0].roll_f,725)
 assert.equal(switched.provider,'nvidia')
 assert.equal(switched.fallback,'groq_rate_limit')
 assert.equal(switched.ai,reply)
 assert(switched.sources[0].urls.length)
 const next={query:'what about ward 5?',history:[...history,{question:question.query,answer:reply,context:'WEST KODUR voters',lookup:switched.sources[0].lookup}]}
 setup(plan.replace('22','5'),'824 women [1]')
 const resumed=await (await request(e,next)).json()
 assert.equal(route(),'nn')
 assert.equal(resumed.fallback,'groq_cooldown')
 assert.equal(calls[0].user.history[1].answer,reply)
 assert.equal(calls[1].user.evidence[0].records[0].roll_f,824)
 now+=13000
 setup(plan.replace('22','5'),'824 women [1]')
 assert.equal((await (await request(e,next)).json()).provider,'groq')
 assert.equal(route(),'gg')
 // Failure during planning must also keep synthesis on NVIDIA.
 setup(429,plan,'1412 [1]')
 assert.equal((await (await request(env(),{query:'Kodur'})).json()).provider,'nvidia')
 assert.equal(route(),'gnn')
 assert.deepEqual(calls[0].messages,calls[1].messages)
 // A rate limit after a second lookup must preserve both evidence groups.
 setup(plan,JSON.stringify({calls:[{name:'polling_stations',arguments:{ward:22}}]}),429,'1412 [1]')
 const extra=await (await request(env(),{query:'Kodur'})).json()
 assert.deepEqual(extra.tools,['wards','polling_stations'])
 assert.equal(route(),'gggn')
 assert.deepEqual(calls[2].messages,calls[3].messages)
 setup(429,429)
 assert.equal((await request(env(),question)).status,429)
 assert.equal(route(),'gn')
 setup(429)
 assert.equal((await request(env(),{...question,provider:'groq'})).status,429)
 assert.equal(route(),'g')
 setup(503)
 assert.equal((await request(env(),question)).status,503)
 assert.equal(route(),'g')
 setup()
 assert.equal((await request({...env(),AI_LIMIT:{limit:()=>({success:false})}},question)).status,429)
 assert.equal(route(),'')
 console.log('Groq default, NVIDIA fallback, preserved evidence and follow-ups, cooldown, recovery and limits passed')
}finally{globalThis.fetch=original;Date.now=clock}
