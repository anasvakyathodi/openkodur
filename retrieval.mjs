// Search the current public directory for candidate rows. The model can answer
// from them, refine the search, or ignore them. No query or answer is cached.
import {wardFor} from './docs/engine.mjs'
const indexes=new WeakMap()
const tokens=s=>String(s||'').normalize().toLowerCase().replace(/\.(?=[a-z])/g,'').split(/[^\p{L}\p{M}\p{N}]+/u).filter(t=>t.length>=3)
function directory(d){
 if(indexes.has(d))return indexes.get(d)
 const entries=[],frequency=new Map()
 for(const name of ['services','civic','benefits','programmes']){
  for(const row of d[name]){
   const label=row.name||row[1]
   const words=new Set(tokens([label,row.ml||row[2],row.keywords,row.school_code].join(' ')))
   for(const w of words)frequency.set(w,1+(frequency.get(w)||0))
   entries.push({words,call:{name,arguments:{query:label}}})
  }
 }
 const index={entries,frequency}
 indexes.set(d,index)
 return index
}
// Match source names despite punctuation and spacing differences.
export function namedSources(d,q){
 const fold=s=>s.normalize().toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu,'')
 const question=fold(q)
 return Object.keys(d.status?.watch||{}).filter(name=>{
  const label=fold(name)
  return label.length>=4&&question.includes(label)
 }).sort((a,b)=>b.length-a.length)
}
export function candidates(d,q,history,allowed){
 const named=namedSources(d,q)
 if(named.length&&allowed.has('status'))return [{name:'status',arguments:{}}]
 const {entries,frequency}=directory(d)
 const words=tokens(q)
 const matches=entries.map(({words:keys,call})=>{
  let score=0
  for(const w of words){
   const key=keys.has(w)?w:[...keys].find(k=>k.length>=5&&w.startsWith(k)||w.length>=4&&k.startsWith(w)&&k.length-w.length===1)
   if(key)score+=1/frequency.get(key)
  }
  return {score,call}
 }).filter(m=>m.score>=0.8).sort((a,b)=>b.score-a.score)
 const choices=matches.slice(0,2).map(m=>m.call)
 // Link a catalogue listing to its dated feed by its canonical source URL.
 for(const choice of choices.slice()){
  if(choice.name!=='programmes')continue
  const page=d.programmes.find(row=>row[1]===choice.arguments.query)?.[5]
  if(page&&Object.entries(d.status.checks).some(([name,feed])=>name.startsWith('District ')&&feed.url===page&&Array.isArray(feed.documents)))choices.push({name:'status',arguments:{}})
 }
 const ward=wardFor(d,q)
 // A ward alone is weak evidence for a detailed request. Let the planner select tools.
 if(ward&&!choices.length&&words.length>7)return []
 if(ward&&!choices.length){
  choices.push({name:'wards',arguments:{ward:ward.WardNumber}})
  if(d.polling_stations.some(x=>x.ward===ward.WardNumber))choices.push({name:'polling_stations',arguments:{ward:ward.WardNumber}})
 }
 const codes=q.match(/(?:#|\bproject\s*|പദ്ധതി\s*)(\d{1,3})\b/i)
 if(codes){
  const project=Number(codes[1])
  const years=[...new Set(d.workrecords.filter(r=>r.project===project).map(r=>r.year))]
  const year=years.find(y=>q.includes(y)||q.replace('–','-').includes(y.slice(0,5)+y.slice(-2)))
  if(year||years.length===1)choices.unshift({name:'project_context',arguments:{project,year:year||years[0]}})
 }
 if(!codes&&!ward){
  const remembered=[]
  // An unavailable model can leave only the question in the browser history.
  // Resolve the last turn once against the current public index in that case.
  const last=history.at(-1)
  const resolved=last?.question&&!last.lookups?.length?candidates(d,last.question,[],allowed):[]
  const prior=resolved.length?{lookups:resolved}:history.findLast(t=>t.lookups?.length)
  for(const c of prior?.lookups||[]){
   if(!allowed.has(c.name)||!c.arguments||typeof c.arguments!=='object'||c.arguments.evidence_id||c.arguments.offset)continue
   if(Object.keys(c.arguments).length||c.name==='status')remembered.push(c)
  }
  if(!choices.length||matches[0]?.score<=1)choices.unshift(...remembered)
 }
 return choices.slice(0,2)
}
