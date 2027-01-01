// Run from push/ with Playwright and Chrome installed. Only the isolated test
// profile receives notifications. No subscription credentials are logged.
const {chromium,devices}=require('playwright-core')
const assert=require('node:assert/strict')
const origin='https://anasvakyathodi.github.io'
const endpoint='https://openkodur-alerts.openkodur.workers.dev'
const url=(process.argv[2]||origin+'/openkodur/')+'#notices'
const post=(path,body)=>fetch(endpoint+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body,signal:AbortSignal.timeout(20000)})
;(async()=>{
 const ctx=await chromium.launchPersistentContext('',{channel:'chrome',...devices['Pixel 7'],headless:true,permissions:['notifications'],ignoreDefaultArgs:['--disable-background-networking','--disable-component-update']})
 let saved
 try{
 ctx.setDefaultTimeout(35000)
 ctx.on('page',p=>p.on('pageerror',e=>console.error(e.name)))
 ctx.on('request',r=>{if(r.url()===endpoint+'/save')saved=r.postData()})
 ctx.on('response',r=>{if(r.url().startsWith(endpoint))console.log(r.url().split('/').pop(),r.status())})
 if(url.startsWith('http://127.0.0.1:')){
  await ctx.route(endpoint+'/**',async route=>{
   const req=route.request(),path=new URL(req.url()).pathname
   const res=await post(path,req.postData())
   await route.fulfill({status:res.status,headers:{'access-control-allow-origin':'*'}})
  })
 }
 const p=await ctx.newPage()
 await p.goto(url)
 await p.locator('.watch summary').tap()
 await p.selectOption('#alerts select','13')
 await p.locator('input[value=housing]').check()
 await p.locator('#alerts [type=submit]').tap()
 await p.locator('.phoneAlerts button').first().tap()
 await p.waitForFunction(()=>document.querySelectorAll('.phoneAlerts button').length===2||document.querySelector('.phoneAlerts [role=status]')?.textContent.includes('Could not'))
 console.log('After enabling',await p.locator('.phoneAlerts [role=status]').innerText())
 assert.equal(await p.locator('.phoneAlerts button').count(),2)
 assert.ok(saved)
 const payload=JSON.parse(saved)
 assert.equal(payload.ward,'13');assert.deepEqual(payload.topics,['housing'])
 console.log('Provider',new URL(payload.subscription.endpoint).hostname)
 await p.close()
 const res=await post('/test',saved)
 console.log('Closed-tab test',res.status)
 assert.equal(res.status,204)
 await new Promise(r=>setTimeout(r,5000))
 const back=await ctx.newPage()
 await back.goto(url)
 await back.waitForFunction(()=>document.querySelectorAll('.phoneAlerts button').length===2)
 const got=await back.evaluate(async()=>{
  const reg=await navigator.serviceWorker.ready
  const list=await reg.getNotifications({tag:'openkodur-test'})
  list.forEach(n=>n.close())
  return list.some(n=>n.title==='OpenKodur')
 })
 console.log('Received in service worker',got)
 await back.locator('#language').tap()
 await back.waitForFunction(()=>document.querySelectorAll('.phoneAlerts button').length===2)
 assert.ok(await back.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await back.locator('.phoneAlerts button').last().tap()
 await back.waitForFunction(()=>document.querySelectorAll('.phoneAlerts button').length===1)
 assert.equal((await post('/test',saved)).status,404)
 saved=null
 assert.ok(got)
 console.log('Mobile opt-in, closed-tab delivery, Malayalam and unsubscribe passed')
 }finally{
 if(saved)await post('/remove',saved).catch(()=>{})
 await ctx.close()
 }
})().catch(e=>{console.error(e.name,e.message.slice(0,240));process.exitCode=1})
