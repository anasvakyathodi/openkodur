const {chromium,devices}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 for(const type of ['iphone','blocked','unsupported']){
  const ctx=await b.newContext(devices[type==='iphone'?'iPhone 13':'Pixel 7'])
  const p=await ctx.newPage()
  p.setDefaultTimeout(10000)
  const uploads=[]
  p.on('request',r=>{if(r.url().includes('openkodur-alerts.'))uploads.push(r.method())})
  if(type==='blocked')await p.addInitScript(()=>{Object.defineProperty(Notification,'requestPermission',{value:async()=>'denied'})})
  if(type==='unsupported')await p.addInitScript(()=>{delete window.PushManager})
  await p.goto((process.argv[2]||'https://anasvakyathodi.github.io/openkodur/')+'#notices')
  await p.locator('.phoneAlerts p').first().waitFor()
  await p.locator('.watch summary').tap()
  await p.selectOption('#alerts select','13')
  await p.locator('#alerts [type=submit]').tap()
  await p.locator('.phoneAlerts p').first().waitFor()
  if(type==='blocked'){
   await p.locator('.phoneAlerts button').tap()
   await p.getByText(/Notifications are blocked/).waitFor()
  }else assert.match(await p.locator('.phoneAlerts').innerText(),type==='iphone'?/Add to Home Screen/:/in-site alerts only/)
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(uploads,[])
  await ctx.close()
  console.log(type,'passed')
 }
 }finally{await b.close()}
})()
