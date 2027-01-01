// Run explicitly against the published read-only server with node scripts/live-test.mjs
import assert from 'node:assert/strict'
import {revision} from '../docs/openkodur.mjs'
const endpoint='https://openkodur-mcp.openkodur.workers.dev/mcp'
let id=0
async function rpc(method,params={}){
 const headers={'Content-Type':'application/json',Accept:'application/json, text/event-stream','Mcp-Method':method,'MCP-Protocol-Version':revision}
 if(params.name)headers['Mcp-Name']=params.name
 const _meta={'io.modelcontextprotocol/protocolVersion':revision,'io.modelcontextprotocol/clientCapabilities':{}}
 const res=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',id:++id,method,params:{...params,_meta}}),signal:AbortSignal.timeout(30000)})
 assert.equal(res.status,200,method)
 const {result}=await res.json()
 assert.equal(result.resultType,'complete')
 assert(!result.isError,params.name)
 return result
}
const cases={
 ask:[{query:'valiyad enthokke project vannu',language:'ml'},r=>r.total===10&&r.title.includes('പദ്ധതി')],
 projects:[{project:145},r=>r.rows[0].spent_INR===0],
 wards:[{ward:13},r=>r.rows[0].Ward_Name==='VALIYAD'],
 places:[{ward:13},r=>r.rows.every(x=>x.ward===13)],
 benefits:[{query:'Old age pension'},r=>r.rows[0].docs.length>0],
 evidence:[{query:'shared-roads'},r=>r.rows[0].id==='shared-roads'],
 programmes:[{query:'LIFE Mission'},r=>r.rows[0][1]==='LIFE Mission'],
 status:[{},r=>Object.keys(r.rows[0].checks).length>=20&&r.rows[0].opportunities.feeds.length===2&&Array.isArray(r.rows[0].opportunities.listings)],
 followup:[{project:145},r=>!!r.rows[0].reason],
 sulekha:[{year:'2026-2027'},r=>r.rows.every(x=>x.year==='2026-2027')],
 priorities:[{query:'safe walk'},r=>r.rows.some(x=>x.scope==='Valiyad')],
 workrecords:[{project:145,year:'2025-2026'},r=>r.rows[0].notices[0].estimate_PAC_INR===423709],
 project_context:[{project:145,year:'2025-2026'},r=>r.rows[0].ledger.spent_INR===0],
 project_mappings:[{query:'G265307#1'},r=>r.rows.some(x=>x.project===145)],
 capabilities:[{},r=>r.available_tools.length===22],
 civic:[{query:'Assistant Engineer'},r=>r.rows.some(x=>x.id==='engineer')],
 polling_stations:[{ward:13},r=>r.total===2],
 elections:[{ward:10,year:2020},r=>r.rows[0].margin===607],
 budget:[{query:'1100101'},r=>r.rows[0].budget_2026_27_INR===8500000],
 accounts:[{query:'Cash and Bank'},r=>r.rows[0].amount_INR===63821188],
 services:[{query:'18458'},r=>r.rows[0].udise==='32051400516'],
 quality:[{},r=>r.rows[0].count>1000]
}
const {tools}=await rpc('tools/list')
assert.deepEqual(tools.map(x=>x.name).sort(),Object.keys(cases).sort())
for(const {name} of tools){
 const [args,check]=cases[name]
 const result=await rpc('tools/call',{name,arguments:args})
 const r=result.structuredContent
 assert.deepEqual(r,JSON.parse(result.content[0].text))
 assert(r.rows.length&&check(r),name)
 assert(r.references.length===r.rows.length&&r.references.every(ref=>ref.urls.length&&ref.urls.every(u=>u.startsWith('https://'))),name)
 console.log(name,'passed',r.total)
}
