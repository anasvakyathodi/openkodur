import {opportunities,mentionsWard} from './engine.mjs'
const key='ok-notices-v1'
export const topics={
 local:['Local notices & meetings','പ്രാദേശിക അറിയിപ്പുകളും യോഗങ്ങളും'],
 work:['Jobs','തൊഴിൽ'],study:['Scholarships','സ്കോളർഷിപ്പുകൾ'],farming:['Farming','കൃഷി'],
 housing:['Housing','ഭവനം'],finance:['Loans & savings','വായ്പയും സമ്പാദ്യവും'],health:['Health','ആരോഗ്യം']
}
function prefs(){
 try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
export function inbox(D,p=prefs()){
 const data=opportunities(D.status)
 const rows=[...data.listings.map(x=>({...x,topic:x.feed==='District jobs'?'work':'local',id:[x.url,x.name,x.expires].join('|')})),...data.changes]
 const selected=rows.filter(x=>{
  if(p.topics?.length&&!p.topics.includes(x.topic))return false
  if(!p.ward)return true
  const wards=D.wards.filter(w=>mentionsWard(w,x.name)||new RegExp('(?:ward|വാർഡ്)\\s*[-:#]?\\s*0?'+w.WardNumber+'(?![0-9])','i').test(x.name))
  return !wards.length||wards.some(w=>String(w.WardNumber)===p.ward)
 })
 return {...data,selected,unread:p.enabled?selected.filter(x=>!p.read?.includes(x.id)):[]}
}
export function notices({D,top,out,t,esc,link,render}){
 const p=prefs(),{selected,feeds,monitored,unread}=inbox(D,p)
 const label=k=>t(...topics[k])
 top.innerHTML+='<div class="watch"><p>'+t('Checked daily. Open the official notice to confirm eligibility and deadlines.','ദിവസവും പരിശോധിക്കുന്നു. യോഗ്യതയും അവസാന തീയതിയും ഔദ്യോഗിക അറിയിപ്പിൽ ഉറപ്പാക്കുക.')+'</p>'+
 '<details class="panel"><summary>'+t('My alerts','എന്റെ അറിയിപ്പുകൾ')+' · '+(p.enabled?t('On','ഓൺ'):t('Off','ഓഫ്'))+'</summary>'+
 '<form id="alerts"><label>'+t('Ward','വാർഡ്')+'<select name="ward"><option value="">'+t('All wards','എല്ലാ വാർഡുകളും')+'</option>'+
 D.wards.map(w=>'<option value="'+w.WardNumber+'" '+(String(w.WardNumber)===p.ward?'selected':'')+'>'+w.WardNumber+' · '+esc(t(w.Ward_Name,w.WardMal))+'</option>').join('')+'</select></label>'+
 '<p>'+t('Notices without a ward stay visible. Leave all interests unchecked to see every topic.','വാർഡ് പറയാത്തവയും കാണിക്കും. എല്ലാ വിഷയങ്ങളും കാണാൻ ഒന്നും തിരഞ്ഞെടുക്കേണ്ടതില്ല.')+'</p>'+
 '<fieldset><legend>'+t('Interests','താൽപര്യങ്ങൾ')+'</legend>'+Object.keys(topics).map(k=>'<label><input type="checkbox" name="topic" value="'+k+'" '+(p.topics?.includes(k)?'checked':'')+'>'+label(k)+'</label>').join('')+'</fieldset>'+
 '<p>'+t('Saved on this browser. Phone notifications are optional below.','ഈ ബ്രൗസറിൽ മാത്രം സൂക്ഷിക്കും. വീണ്ടും തുറക്കുമ്പോൾ പുതിയവയുടെ എണ്ണം തിരയാം എന്നതിൽ കാണാം. ഫോൺ അറിയിപ്പുകൾ താഴെ ഓൺ ചെയ്യാം.')+'</p>'+
 '<button type="submit">'+t('Save alerts','സൂക്ഷിക്കുക')+'</button> '+(p.enabled?'<button type="button" id="forgetAlerts">'+t('Turn off & reset','ഓഫ് ചെയ്യുക')+'</button>':'')+'</form></details></div>'
 const list=(a,empty)=>a.length?a.map(x=>'<article><small>'+label(x.topic)+(unread.includes(x)?' · '+t('Unread','വായിച്ചിട്ടില്ല'):'')+'</small><h3>'+link(x.url,x.name)+'</h3><p>'+esc(x.feed)+' · '+(x.expires?t('Listed until ','പട്ടികയിലെ അവസാന തീയതി ')+esc(x.expires):t('First seen ','ആദ്യം കണ്ടത് ')+esc(x.first_seen.slice(0,10)))+'</p></article>').join(''):'<p>'+empty+'</p>'
 out.innerHTML='<div class="watch">'+(unread.length?'<button id="markRead">'+t('Mark as read','വായിച്ചതായി അടയാളപ്പെടുത്തുക')+' ('+unread.length+')</button>':'')+
 '<h2>'+t('Dated district notices','തീയതിയുള്ള ജില്ലാ അറിയിപ്പുകൾ')+'</h2>'+list(selected.filter(x=>x.expires),t('No matching current listings verified.','നിലവിൽ പൊരുത്തപ്പെടുന്ന അറിയിപ്പുകൾ സ്ഥിരീകരിച്ചിട്ടില്ല.'))+
 '<h2>'+t('Source changes · 30 days','ഉറവിടങ്ങളിലെ മാറ്റങ്ങൾ · 30 ദിവസം')+'</h2><p>'+t('Newly spotted items may be older publications. Application status is unverified.','പുതുതായി കണ്ടെത്തിയവ പഴയ പ്രസിദ്ധീകരണങ്ങളാകാം. അപേക്ഷ സ്വീകരിക്കുന്നുണ്ടോ എന്ന് ഉറപ്പാക്കുക.')+'</p>'+list(selected.filter(x=>!x.expires),t('No matching changes since monitoring started within this period.','ഈ കാലയളവിൽ പൊരുത്തപ്പെടുന്ന മാറ്റങ്ങൾ കണ്ടെത്തിയില്ല.'))+
 '<h2>'+t('Official pages','ഔദ്യോഗിക പേജുകൾ')+'</h2>'+[...feeds,...monitored].map(f=>'<article>'+link(f.url,f.name)+'<p>'+label(f.topic||(f.name==='District jobs'?'work':'local'))+' · '+(f.fresh?t('Checked ','പരിശോധിച്ചത് '):t('Update overdue · last success ','പുതുക്കണം · അവസാന പരിശോധന '))+esc(f.checked?.slice(0,10)||'—')+'</p></article>').join('')+'</div>'
 const watch=top.querySelector('.watch')
 const sync=import('./push.mjs').then(m=>m.setupPush(watch,p,t))
 const save=async (value,change=true)=>{
  if(change&&!await (await sync)(value))return
  try{if(value)localStorage.setItem(key,JSON.stringify(value));else localStorage.removeItem(key)}
  catch{alert(t('Could not save preferences.','സൂക്ഷിക്കാനായില്ല.'));return}
  render()
 }
 top.querySelector('#alerts').onsubmit=e=>{
  e.preventDefault()
  const form=new FormData(e.currentTarget)
  save({enabled:true,ward:form.get('ward'),topics:form.getAll('topic'),read:p.read||[]})
 }
 top.querySelector('#forgetAlerts')?.addEventListener('click',()=>save(null))
 out.querySelector('#markRead')?.addEventListener('click',()=>save({...p,read:[...new Set([...(p.read||[]),...selected.map(x=>x.id)])].slice(-500)},false))
}
