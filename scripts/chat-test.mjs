// Optional browser regression. Install playwright-core and Chrome, serve docs, then
// run node scripts/chat-test.mjs http://localhost:8341/ or pass a deployed URL.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const width of [360,1280]){
  const page=await browser.newPage({viewport:{width,height:780}})
  const errors=[]
  let requests=0,release
  const turns=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  if(width===360){
   await page.route('**/data/wards.json',async route=>{
    await new Promise(resolve=>{release=resolve})
    await route.continue()
   })
  }else await page.addInitScript(()=>localStorage.setItem('ok-lang','ml'))
  await page.route('**/ask',async route=>{
   turns.push(route.request().postDataJSON())
   requests++
   if(requests===1)return route.fulfill({json:{provider:'nvidia',fallback:'groq_rate_limit',ai:'വലിയാട്ടിൽ 10 പദ്ധതികൾ [1]',sources:[{index:1,title:'Projects',tool:'ask',lookup:{name:'project_context',arguments:{project:282,year:'2025-2026'}},urls:['https://example.org/plan']}]}})
   if(requests===4)await new Promise(resolve=>{release=resolve})
   await route.abort()
  })
  const waiting=page.waitForRequest('**/data/wards.json')
  await page.goto(process.argv[2]||'http://localhost:8341/',{waitUntil:'domcontentloaded'})
  await waiting
  if(width===360){
   await page.click('#language')
   release()
  }
  await page.waitForSelector('#useAI',{state:'attached'})
  assert(await page.isChecked('#useAI'))
  assert.match(await page.textContent('#agent #privacy'),/Groq.*NVIDIA/)
  async function send(q,expected){
   await page.fill('#message',q)
   await page.click('#send')
   await page.locator('.history .answer').filter({hasText:expected}).first().waitFor({timeout:3000}).catch(async e=>{console.error(requests,errors,(await page.innerText('.history')).slice(0,400));throw e})
  }
  await send('valiyad projects','10 പദ്ധതികൾ')
  await page.waitForSelector('.reply .cite')
  assert.equal(requests,1)
  assert.equal(turns[0].provider,'auto')
  await page.locator('.answer').getByText(/Groq.*NVIDIA/).waitFor()
  assert.equal(await page.locator('.localRecords').count(),0)
  await send('athinte karyam parayuo?', 'പ്രാദേശിക തിരയൽ')
  await page.locator('.priorRecords summary').click({timeout:4000})
  assert((await page.locator('.priorRecords').innerText()).includes('₹2,87,905'))
  assert.equal(turns[1].history[0].question,'valiyad projects')
  assert(turns[1].history[0].answer.includes('10'))
  await page.click('#wipe')
  await send('വലിയാട് വോട്ടർമാർ','1,761')
  await page.getByText('പ്രാദേശിക തിരയൽ',{exact:false}).waitFor()
  await page.click('#wipe')
  await send('Valiyad voters','പരിശോധിക്കുന്നു')
  await page.waitForSelector('.thinking')
  await page.waitForFunction(()=>document.querySelector('#stopAnswer:not([hidden])'))
  assert.equal(requests,4)
  assert.deepEqual(turns[3].history,[])
  await page.click('#wipe')
  release()
  await page.locator('.intro').waitFor()
  assert.equal(await page.locator('.answer').count(),0)
  await page.click('.preferences summary')
  await page.uncheck('#useAI')
  await send('Valiyad voters','1,761')
  assert.equal(requests,4)
  await page.unroute('**/data/wards.json')
  await page.reload()
  await page.waitForSelector('#useAI',{state:'attached'})
  assert(!await page.isChecked('#useAI'))
  assert.deepEqual(errors,[])
  await page.close()
  console.log('Malayalam chat with AI enabled, failed and delayed passed at '+width+'px')
 }
}finally{await browser.close()}
