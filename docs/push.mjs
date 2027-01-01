import {publicKey} from './push-key.mjs'
const base='https://openkodur-alerts.openkodur.workers.dev'
const key=Uint8Array.from(atob(publicKey.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0))
async function send(path,sub,prefs={}){
 const response=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({subscription:sub.toJSON(),ward:prefs.ward,topics:prefs.topics,lang:document.documentElement.lang}),
  signal:AbortSignal.timeout(15000)})
 if(!response.ok)throw Error(String(response.status))
}
export function setupPush(host,p,t){
 const panel=document.createElement('section')
 panel.className='panel phoneAlerts'
 host.append(panel)
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone
 const heading=document.createElement('h2')
 heading.textContent=t('Phone notifications','ഫോൺ അറിയിപ്പുകൾ')
 const info=document.createElement('p'),controls=document.createElement('div'),status=document.createElement('p')
 status.setAttribute('role','status')
 panel.append(heading,info,controls,status)
 let reg,sub,busy=false
 const error=e=>{
  status.textContent=e.name==='NotAllowedError'||Notification.permission==='denied'?t('Notifications are blocked. Allow them in your browser settings.','ബ്രൗസർ ക്രമീകരണങ്ങളിൽ അറിയിപ്പുകൾ അനുവദിക്കുക.'):
   e.message==='429'?t('Please wait a minute and try again.','ഒരു മിനിറ്റ് കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.'):
   t('Could not confirm this change. Check your connection and try again.','മാറ്റം സ്ഥിരീകരിക്കാനായില്ല. ഇന്റർനെറ്റ് പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.')
 }
 function button(label,fn){
  const b=document.createElement('button')
  b.type='button';b.textContent=label
  b.onclick=async()=>{
   if(busy)return
   busy=true;status.textContent=t('Please wait…','കാത്തിരിക്കുക…')
   for(const x of controls.children)x.disabled=true
   try{await fn()}catch(e){error(e)}
   finally{busy=false;draw()}
  }
  controls.append(b)
 }
 async function off(){
  if(!sub)return
  await send('/remove',sub)
  if(!await sub.unsubscribe()&&await reg.pushManager.getSubscription())throw Error('unsubscribe')
  sub=null
  status.textContent=t('Phone notifications are off.','ഫോൺ അറിയിപ്പുകൾ ഓഫ് ചെയ്തു.')
 }
 function draw(){
  controls.replaceChildren()
  if(sub){
   info.textContent=t('Phone notifications enabled. Saving your alerts updates this device’s filters and language.','ഫോൺ അറിയിപ്പുകൾ ഓണാണ്. മാറ്റങ്ങൾ സൂക്ഷിക്കുമ്പോൾ ഭാഷയും താൽപര്യങ്ങളും പുതുക്കും.')
   button(t('Send test','പരീക്ഷിക്കുക'),async()=>{
    try{await send('/test',sub)}
    catch(e){
     if(!['404','410'].includes(e.message))throw e
     await sub.unsubscribe();sub=null
     status.textContent=t('Subscription expired. Enable again.','വീണ്ടും ഓൺ ചെയ്യുക.');return
    }
    status.textContent=t('Test accepted by the push service. Check your notifications.','പരീക്ഷണ സന്ദേശം അയച്ചു. അറിയിപ്പുകൾ പരിശോധിക്കുക.')
   })
   button(t('Turn off push','ഫോൺ അറിയിപ്പുകൾ നിർത്തുക'),off)
  }else if(p.enabled){
   info.textContent=t('Receive new matches even when the site is closed. OpenKodur stores a private browser subscription, saved ward, interests and language on Cloudflare until you turn off push or the subscription expires.','സൈറ്റ് അടച്ചാലും പുതിയ അറിയിപ്പുകൾ ലഭിക്കും. ഓഫ് ചെയ്യുന്നതുവരെയോ കാലാവധി തീരുന്നതുവരെയോ ബ്രൗസർ സബ്സ്ക്രിപ്ഷൻ, വാർഡ്, താൽപര്യങ്ങൾ, ഭാഷ എന്നിവ ക്ലൗഡ്ഫ്ലെയറിൽ സ്വകാര്യമായി സൂക്ഷിക്കും.')
   button(t('Enable notifications','അറിയിപ്പുകൾ ഓൺ ചെയ്യുക'),async()=>{
    if(await Notification.requestPermission()!=='granted')throw new DOMException('Denied','NotAllowedError')
    const next=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
    try{await send('/save',next,p)}catch(e){await next.unsubscribe();throw e}
    sub=next
    status.textContent=t('Enabled. Send a test to check delivery.','ഓൺ ചെയ്തു. ഒരു സന്ദേശം അയച്ച് പരിശോധിക്കുക.')
   })
  }else{
   info.textContent=t('Choose a ward and interests under My alerts and save to enable push.','ഫോൺ അറിയിപ്പുകൾക്കായി എന്റെ അറിയിപ്പുകളിൽ വാർഡും താൽപര്യങ്ങളും സൂക്ഷിക്കുക.')
   button(t('Choose alerts','തിരഞ്ഞെടുക്കുക'),()=>{
    const details=host.querySelector('details');details.open=true;details.querySelector('select').focus()
    status.textContent=''
   })
  }
 }
 const init=async()=>{
  if(ios&&!standalone){
   info.textContent=t('On iPhone or iPad (iOS 16.4+), tap Share → Add to Home Screen. Open OpenKodur from that icon to enable notifications.','ഐഫോണിലും ഐപാഡിലും (16.4+) Share → Add to Home Screen തിരഞ്ഞെടുക്കുക. പുതിയ ഐക്കണിൽ നിന്ന് തുറക്കുക.');return
  }
  if(!('serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window)){
   info.textContent=t('This browser supports in-site alerts only.','ഈ ബ്രൗസറിൽ സൈറ്റിലെ അറിയിപ്പുകൾ മാത്രം ലഭിക്കും.');return
  }
  await navigator.serviceWorker.register('./sw.js')
  reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('registration')),10000))])
  sub=await reg.pushManager.getSubscription()
  draw()
 }
 const ready=init().catch(()=>{
  info.textContent=t('Phone notifications unavailable. In-site alerts still work. Reload to retry.','ഫോൺ അറിയിപ്പുകൾ ലഭ്യമല്ല. സൈറ്റിലെ അറിയിപ്പുകൾ തുടരും. വീണ്ടും തുറക്കുക.')
  return false
 })
 return async next=>{
  if(busy)return false
  const ok=await ready
  if(ok===false)return true
  if(!sub)return true
  busy=true
  try{if(next)await send('/save',sub,next);else await off();return true}
  catch(e){error(e);return false}
  finally{busy=false}
 }
}
