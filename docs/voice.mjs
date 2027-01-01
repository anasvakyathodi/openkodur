export function voice(panel,input,t){
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
 const mic=document.createElement('button'),status=document.createElement('div')
 mic.id='mic';mic.type='button';mic.setAttribute('aria-pressed','false')
 mic.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/></svg>'
 input.after(mic)
 status.id='dictation';status.setAttribute('role','status')
 input.parentElement.before(status)
 let active
 function reset(){
  active=null;input.readOnly=false;panel.querySelector('#send').disabled=false;mic.setAttribute('aria-pressed','false')
  mic.title= t('Speak in Malayalam','മലയാളത്തിൽ സംസാരിക്കുക');mic.setAttribute('aria-label',mic.title)
 }
 function cancel(){
  const rec=active;reset();rec?.abort()
  status.textContent=t('Malayalam mic · Your browser may process audio online.','മലയാളത്തിൽ പറയാം · ബ്രൗസർ ശബ്ദം ഓൺലൈനായി കൈകാര്യം ചെയ്തേക്കാം.')
 }
 mic.onclick=()=>{
  if(active){active.stop();return}
  const fallback=t('Use your keyboard mic with Malayalam selected, or type here.','കീബോർഡിൽ മലയാളം തിരഞ്ഞെടുത്ത് മൈക്ക് ഉപയോഗിക്കുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക.')
  if(!Recognition){status.textContent=fallback;input.focus();return}
  const rec=active=new Recognition()
  rec.lang='ml-IN';rec.continuous=false;rec.interimResults=true
  const start=input.value.trim()
  input.readOnly=true;panel.querySelector('#send').disabled=true
  mic.setAttribute('aria-pressed','true');mic.title=t('Stop listening','നിർത്തുക');mic.setAttribute('aria-label',mic.title)
  status.textContent='കേൾക്കുന്നു… · '+t('Tap mic to stop','നിർത്താൻ മൈക്ക് അമർത്തുക')
  rec.onresult=e=>{
   if(active!==rec)return
   const text=[start,...Array.from(e.results,r=>r[0].transcript)].join(' ').trim()
   input.value=text.slice(0,input.maxLength)
   status.textContent=text.length>input.maxLength?t('Shortened to 240 characters. Review before sending.','240 അക്ഷരമാക്കി ചുരുക്കി. പരിശോധിക്കുക.'):t('Review the text, then send.','പരിശോധിച്ച ശേഷം അയയ്ക്കുക.')
  }
  rec.onerror=()=>{if(active===rec){reset();status.textContent=fallback}}
  rec.onend=()=>{if(active===rec){reset();if(input.value.trim()===start)status.textContent=fallback;input.focus()}}
  try{rec.start()}catch{reset();status.textContent=fallback}
 }
 cancel()
 panel.addEventListener('close',cancel)
 return cancel
}
