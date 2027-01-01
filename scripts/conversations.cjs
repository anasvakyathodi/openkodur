// Live, opt-in. Real AI quota. Use only public questions.
const {chromium}=require('playwright-core')
const cases=[
['ask','valiyad enthokke project vannu','athil ethokke zero aanu?'],
['wards','valiyad wardil ethra voters und?','athil pennungal ethra?'],
['projects','2025-26 project 323 nu ethra paisa vechu?','athil ethra chelavayi?'],
['places','ward 13 il mapil enthellam sthalangal und?','athil school undo?'],
['benefits','vardhakya pension kittan entha yogyatha?','athinu enthu rekha venam?'],
['evidence','Valiyad East Kodur shared road paniyude thelivu entha?','athinte report eth page il aanu?'],
['programmes','LIFE Mission vazhi veedu kittan evide nokkanam?','athinte official link tharumo?'],
['status','OpenKodur data avasanam eppo update cheythu?','ethenkilum source check fail aayo?'],
['followup','2025-26 project 145 inu zero expense aayath enthukonda?','athu 2026-27 lekku carry forward cheytho?'],
['sulekha','2026-27 Sulekha yil Valiyad entha padhathikal ullathu?','athil road pani undo?'],
['priorities','Valiyad nadakkan safe aakkan enthokke cheyyanam enna nirdesham und?','athu sanction aayittundo?'],
['workrecords','2025-26 project 145 tender estimate ethra?','athinte notice date um duration um parayamo?'],
['project_context','2025-26 project 145 nte full details um tender um chelavum parayamo?','athu complete aaya date ariyamo?'],
['project_mappings','G265307#1 ethu project aayi bandhappettirikkunnu?','athinte project number parayamo?'],
['capabilities','ningalkku enthokke vivarangal paranju tharan pattum?','election details um kittumo?'],
['civic','Kodur panchayat Assistant Engineer ne engane bandhappedam?','phone number undo?'],
['polling_stations','ward 13 il vote cheyyan ethokke booth und?','athinte location evideya?'],
['elections','2020 ward 10 election il aara jayiche?','ethra vote margin undayirunnu?'],
['budget','2026-27 budget il 1100101 head il ethra rupa und?','kazhinja varsham ethrayirunnu?'],
['accounts','Kodur annual accounts il cash and bank balance ethra?','athu ethu financial year aanu?'],
['services','school code 18458 ethu school aanu?','athinte UDISE number parayamo?'],
['quality','OpenKodur data quality check il ethra labels parishodhichu?','athil prashnangal undo?']
]
const provider=process.env.PROVIDER||'auto'
if(!['auto','groq','nvidia'].includes(provider))throw Error('Unknown provider')
const url=new URL(process.env.CHAT_URL||'https://anasvakyathodi.github.io/openkodur/')
if(provider==='auto')url.searchParams.delete('provider')
else url.searchParams.set('provider',provider)
let slot=0
async function conversation(b,[target,...questions]){
 const p=await b.newPage({viewport:{width:390,height:844}})
 try{
  await p.addInitScript(()=>localStorage.setItem('ok-lang','ml'))
  await p.goto(url.href)
  await p.waitForSelector('#message')
  const privacy=await p.innerText('#privacy')
  if(!(provider==='auto'?['groq','nvidia']:[provider]).every(x=>privacy.toLowerCase().includes(x)))throw Error('Wrong provider notice')
  for(const [i,q] of questions.entries()){
   await p.fill('#message',q)
   const start=Math.max(Date.now(),slot)
   slot=start+(provider==='nvidia'?8200:12500)
   await p.waitForTimeout(Math.max(0,start-Date.now()))
   let response,body
   const capture=r=>{
    if(r.url().endsWith('/ask')&&r.request().method()==='POST'){
     response=r
     body=r.json().catch(()=>null)
    }
   }
   p.on('response',capture)
   await p.click('#send')
   await p.locator('.history .answer').nth(i).waitFor()
   await p.waitForSelector('.thinking',{state:'hidden',timeout:56000})
   p.off('response',capture)
   const data=await body
   const shown=await p.locator('.history .answer').nth(i).innerText()
   const req=response?.request().postDataJSON()
   console.log(JSON.stringify({target,q,turn:i+1,mode:req?.provider,provider:data?.provider,fallback:data?.fallback,model:data?.model,status:response?.status(),history:req?.history.length,tools:data?.tools,refs:data?.sources,ai:data?.ai,shown,ms:Date.now()-start}))
  }
 }finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  const queue=cases.filter(([target])=>process.argv.length===2||process.argv.slice(2).includes(target))
  if(!queue.length)throw Error('No matching cases')
  async function next(){
   while(queue.length){
    const row=queue.shift()
    try{await conversation(b,row)}catch(e){console.error(row[0],e.message);process.exitCode=1}
   }
  }
  await Promise.all([next(),next(),next()])
 }finally{await b.close()}
})()
