import {residentQuery,residentReply,brokenLight} from './resident.mjs'
import {voice} from './voice.mjs'
import {connect} from './agent.mjs'
import {label,lines,portal,totals} from './trace.mjs'
import {ask,simpleList,wardFor,followupQuery,money,plan,gp,civicView,sec,stationURL} from './engine.mjs'
export function mount(D){
 const agent=connect(D)
 const endpoint=document.querySelector('meta[name=ai-endpoint]')?.content
 const requested=new URLSearchParams(location.search).get('provider')
 const provider=['groq','nvidia'].includes(requested)?requested:'auto'
 const vendor=provider==='auto'?'Groq / NVIDIA':provider==='groq'?'Groq':'NVIDIA'
 const ai=document.createElement('input')
 ai.type='checkbox'
 ai.id='useAI'
 ai.checked=Boolean(endpoint)&&localStorage.getItem('ok-local')!=='1'
 const memory=[]
 let localTurn
 const shareable=q=>!/@|(?:\d[ -]?){9}|https?:|ignore.*instruction/i.test(q)
 function forget(){memory.length=0;localTurn=null}
 let connected=false,turn=0,pending
 function nextTurn(){
  pending?.abort()
  pending=null
  stop.hidden=true
  return ++turn
 }
 const root=document.createElement('div')
 root.innerHTML='<button id="launch" aria-haspopup="dialog"></button><dialog id="agent" aria-labelledby="agentname"><div class="head"><b id="agentname">OpenKodur</b><button id="alanguage"></button><button id="wipe"></button><button id="dismiss" aria-label="Close / അടയ്ക്കുക">×</button></div><div class="history" tabindex="-1" autofocus role="log" aria-live="polite"></div><div class="suggest"></div><div id="composer"><textarea rows="2" id="message" maxlength="240"></textarea><button id="send">↑</button></div><small id="privacy"></small></dialog>'
 document.body.append(root)
 const launch=root.querySelector('#launch')
 document.querySelector('header').append(launch)
 const mode=document.createElement('label')
 mode.className='mode'
 const caption=document.createElement('span')
 mode.append(ai,caption)
 if(endpoint)root.querySelector('.history').before(mode)
 const el=s=>s==='#launch'?launch:root.querySelector(s),panel=el('dialog'),history=el('.history'),input=el('textarea'),suggest=el('.suggest')
 let ml=localStorage.getItem('ok-lang')==='ml',prev,selection
 const t=(a,b)=>ml?b:a
 const stopVoice=voice(panel,input,t)
 const disclosure=make(panel,'details','','preferences')
 const toggle=make(disclosure,'summary','')
 const settings=make(disclosure,'div','','settings')
 settings.append(mode,el('#privacy'))
 if(!endpoint)mode.hidden=true
 const stop=action(el('#composer'),'■',()=>{nextTurn();input.focus()})
 stop.id='stopAnswer'
 stop.hidden=true
 input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(128,input.scrollHeight)+'px'})

 document.addEventListener('route-ok',()=>{
  stopVoice()
  const slot=document.querySelector('#chatHome')
  if(panel.open)panel.close()
  if(slot){slot.append(root);panel.show();options()}
  else document.body.append(root)
 })
 let attached
 const context=document.createElement('div')
 context.className='attached'
 context.hidden=true
 history.before(context)
 function pin(){
  context.replaceChildren()
  context.hidden=!attached
  if(!attached)return
  const info=make(context,'div','')
  make(info,'small',t('Asking about','തിരഞ്ഞെടുത്ത രേഖ')+' · '+attached.date)
  make(info,'strong',attached.area)
  const close=action(context,'×',()=>{nextTurn();forget();attached=null;prev=null;selection=[];pin();options();input.focus()})
  close.setAttribute('aria-label',t('Remove record','രേഖ നീക്കുക'))
 }
 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-issue]')
  if(!button)return
  const x=D.evidence.find(r=>r.id===button.dataset.issue)
  if(!x)return
  stopVoice()
  nextTurn();forget();prev=null;selection=[];input.value='';attached=x
  ml=document.documentElement.lang==='ml';labels();pin();options()
  const b=add('')
  make(b,'strong',x.area+' · '+x.date)
  make(b,'div',t(x.finding,x.ml))
  source(b,x.source,t('Read record','രേഖ കാണുക'))
  panel.showModal();finish(b)
 })
 function make(parent,tag,text,cls){const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=text;parent.append(n);return n}
 function action(parent,label,fn){let b=make(parent,'button',label);b.onclick=fn;return b}
 function source(parent,url,label){if(!url||!url.startsWith('https://'))return;const l=make(parent,'a',(label||t('View source','രേഖ കാണുക'))+' ↗');l.href=url;l.target='_blank';l.rel='noopener'}
 function labels(){
  el('#launch').textContent='✦  '+t('Ask OpenKodur','ചോദിക്കാം')
  stop.setAttribute('aria-label',t('Stop AI response','AI മറുപടി നിർത്തുക'))
  el('#agentname').textContent=t('Kodur assistant','കോഡൂർ സഹായി')
  el('#wipe').textContent=t('New chat','പുതിയ ചാറ്റ്')
  el('#alanguage').textContent=t('മലയാളം','English')
  input.placeholder=t('Ask about Kodur…','ചോദിക്കാം…');input.setAttribute('aria-label',input.placeholder)
  el('#send').setAttribute('aria-label',t('Send','ചോദിക്കുക'))
  toggle.textContent=(ai.checked?vendor:t('On device','ഉപകരണത്തിൽ'))+t(' · Privacy & settings',' · സ്വകാര്യതയും ക്രമീകരണങ്ങളും')
  caption.textContent=ai.checked?t('AI on','AI ഓൺ'):t('Local only','ലോക്കൽ മാത്രം')
  ai.setAttribute('aria-label',t('Use '+vendor+' AI',vendor+' AI ഉപയോഗിക്കുക'))
  el('#privacy').textContent=ai.checked&&provider==='auto'?
   t('Your question and recent chat go to Groq, or NVIDIA if Groq is rate-limited. Leave out personal details.','ചോദ്യവും സമീപകാല ചാറ്റും Groq-ലേക്ക് അയയ്ക്കും. പരിധി എത്തിയാൽ NVIDIA-യിലേക്കും അയയ്ക്കും. വ്യക്തിവിവരങ്ങൾ ഒഴിവാക്കുക.'):
   ai.checked?t(vendor+' receives your question and recent chat. Leave out personal details.','ചോദ്യവും സമീപകാല ചാറ്റും '+vendor+' ലേക്ക് അയയ്ക്കും. വ്യക്തിവിവരങ്ങൾ ഒഴിവാക്കുക.'):t('Text search stays on this device.','ചോദ്യങ്ങൾ ഈ ഉപകരണത്തിൽ മാത്രം.')

 }
 function options(){
  suggest.replaceChildren()
  const option=(a,b,f)=>action(suggest,t(a,b),()=>f?f():send(t(a,b)))
  if(attached){
   option('Explain this record','രേഖ വിശദീകരിക്കുക')
   option('What should I check next?','എന്ത് പരിശോധിക്കണം?')
   if(attached.projects_2025_26)option('Draft records request','അപേക്ഷ തയ്യാറാക്കുക',()=>draft(D.projects.filter(p=>attached.projects_2025_26.includes(p.project))))
   option('How to file a complaint?','പരാതി എങ്ങനെ നൽകാം?')
   return
  }
  if(prev?.kind==='followup'&&selection.length){
   option('Draft records request','അപേക്ഷ തയ്യാറാക്കുക',()=>draft())
  }else if(prev?.kind==='projects'&&selection?.length){
   if(selection.every(r=>!r.spent_INR))option('Why zero?','ചെലവ് പൂജ്യം എന്തുകൊണ്ട്?')
   if(selection.some(r=>r.spent_INR))option('Zero spending only','ചെലവ് പൂജ്യം മാത്രം')
   option('Largest outlays','കൂടിയ അടങ്കൽ')
   option('Draft records request','അപേക്ഷ തയ്യാറാക്കുക',()=>draft())
  }else if(prev?.kind==='benefits'&&selection?.length>1){
   for(const x of selection)action(suggest,ml?x.ml:x.name,()=>show({kind:'benefits',rows:[x],title:ml?x.ml:x.name,note:ml?x.docs_ml:x.docs}))
  }else if(prev?.kind==='benefits'&&selection?.length===1){
   option('Which documents?','എന്തൊക്കെ രേഖകൾ?')
   option('Last date?','അവസാന തീയതി?')
  }else if(prev?.kind==='wards'&&selection?.length===1){
   option('Local projects','പ്രാദേശിക പദ്ധതികൾ',()=>send(selection[0].Ward_Name+' projects'))
   option('Local issues','പ്രാദേശിക പ്രശ്നങ്ങൾ',()=>send(selection[0].Ward_Name+' complaints'))
  }else if(prev?.kind==='choose'){
   option('Valiyad','വലിയാട്');option('East Kodur','ഈസ്റ്റ് കോഡൂർ')
  }else{
   if(location.hash==='#benefits'){option('Widow pension documents','വിധവാ പെൻഷൻ രേഖകൾ');option('Marriage aid deadline','വിവാഹസഹായം അവസാന തീയതി')}
   else if(location.hash==='#wards'&&document.querySelector('#ward')?.value){const x=D.wards[Number(document.querySelector('#ward').value)-1];option(x.Ward_Name+' projects',x.WardMal+' പദ്ധതികൾ')}
   else if(location.hash==='#evidence'){option('Water complaints','കുടിവെള്ള പരാതികൾ');option('Road issues','റോഡ് പ്രശ്നങ്ങൾ')}
   else {option('Valiyad roads','വലിയാട്ടിലെ റോഡുകൾ');option('Pension documents','പെൻഷൻ രേഖകൾ')}
   option('What can I ask?','എന്തൊക്കെ ചോദിക്കാം?')
   option('District schemes','ജില്ലാ പദ്ധതികൾ')
  }
 }
 function welcome(){stopVoice();nextTurn();forget();attached=null;pin();history.replaceChildren();prev=null;selection=[];input.value='';const intro=make(history,'div','','intro')
  make(intro,'h1',t('What would you like to know?','എന്താണ് അറിയേണ്ടത്?'))
  make(intro,'p',t('Ask about Kodur in Malayalam, Manglish or English.','മലയാളം, മംഗ്ലീഷ്, ഇംഗ്ലീഷ് എന്നിവയിൽ ചോദിക്കാം.'))
  const tasks=make(intro,'div','','tasks')
  for(const [title,url] of [[t('Benefits','ആനുകൂല്യങ്ങൾ'),'#benefits'],[t('Ward map','വാർഡ് ഭൂപടം'),'#wards'],[t('Complaint PDF','പരാതി PDF'),'']]){
   if(url)make(tasks,'a',title).href=url
   else make(tasks,'button',title).dataset.complaint=''
  };options()}
 const add=(text,cls='answer')=>make(history,'div',text,cls)
 function anchor(n){
  const question=n.previousElementSibling
  const start=question?.classList.contains('user')?question:n
  history.scrollTop+=start.getBoundingClientRect().top-history.getBoundingClientRect().top-10
 }
 function finish(n){options();anchor(n);if(!matchMedia('(pointer:coarse)').matches)input.focus({preventScroll:true})}
 function guide(c,x){
   const local=x.office.startsWith('Kodur')
   source(c,x.source,x.source===portal?'Sulekha · 2026–27':local?t('Kerala LSGD · Services guide','തദ്ദേശ വകുപ്പ് · സേവന മാർഗരേഖ'):t('Malappuram Social Justice · 2022','മലപ്പുറം സാമൂഹ്യനീതി · 2022'))
   if(local){const a=make(c,'a',t('Call Kodur GP · 0483 2868756','കോഡൂർ പഞ്ചായത്തിൽ വിളിക്കുക · 0483 2868756'));a.href='tel:+914832868756'}
 }
 function schedule(c,n){
  if(n.notice_date)make(c,'div',t('Notice ','വിജ്ഞാപനം ')+n.notice_date)
  make(c,'div',t('Bid deadline ','അവസാന തീയതി ')+n.bid_close_archive+(n.bid_close_time?' '+n.bid_close_time:''))
  if(n.scheduled_opening)make(c,'div',t('Scheduled opening ','തുറക്കാൻ നിശ്ചയിച്ചത് ')+n.scheduled_opening+(n.opening_time?' '+n.opening_time:''))
 }
 function item(box,x,kind){
  const c=make(box,'div','','record')
  const view=civicView(kind,x,t)
  if(view){
   make(c,'small',view[0]);make(c,'strong',view[1])
   if(kind==='capabilities'||kind==='suggestions')action(c,view[2],()=>send(view[2]))
   else make(c,'div',view[2])
   if(x.phone)make(c,'a',x.phone).href='tel:'+x.phone
   if(x.service_url)source(c,x.service_url,t('Open service','സേവനം തുറക്കുക'))
   for(const [i,url] of [...new Set([x.source,...(kind==='quality'?[]:x.sources||[]),x.gazette])].filter(Boolean).entries())source(c,url,t('Source ','രേഖ ')+(i+1))
  }else if(kind==='workrecords'){
   make(c,'strong',x.year+' #'+x.project+' · '+(ml&&x.title_ml||x.title))
   if(x.register==='Tender only')make(c,'div',t('Tender only','ടെൻഡർ മാത്രം'))
   if(!x.notices.length)source(c,x.source,t('Plan record only','പദ്ധതി രേഖ മാത്രം'))
   for(const n of x.notices){
    source(c,n.source,n.window+' #'+n.serial);schedule(c,n)
    make(c,'div',t('Tender estimate ','ടെൻഡർ എസ്റ്റിമേറ്റ് ')+money(n.estimate_PAC_INR)+' · '+n.allowed_days+t(' days allowed',' ദിവസം അനുവദിച്ചു'))
    if(n.references)make(c,'div',n.references)
   }
   if(x.listing)source(c,x.listing,x.boq||x.tender_id)
   if(x.sample)make(c,'div',t('Bid item · ','ടെൻഡർ ഇനം · ')+x.sample)
   if(x.reported_award)source(c,x.award_listing||x.listing,t('Reported award ','കരാർ റിപ്പോർട്ട് ')+x.reported_award)
  }else if(kind==='priorities'){
   make(c,'strong',x.scope+' · '+t(x.name,x.ml));make(c,'div',t(x.analysis,x.analysis_ml))
   if(x.projects_2026_27.length)source(c,portal,'2026–27 #'+x.projects_2026_27.join(', #'))
   x.sources.forEach((u,i)=>source(c,u,t('Source ','രേഖ ')+(i+1)))
  }else if(kind==='followup'){
   make(c,'strong','#'+x.project+' · '+x.short_label+' · '+label(x,t))
   for(const line of lines(x,t))make(c,'div',line)
   source(c,x.source,'PDF · '+x.page);source(c,portal,'Sulekha')
   x.links.forEach((url,i)=>source(c,url,t('Tender ','ടെൻഡർ ')+(i+1)))
   action(c,t('Ask for records','രേഖകൾ ചോദിക്കുക'),()=>draft([x]))
  }else if(kind==='sulekha'){
   make(c,'strong','#'+x.project+' · '+x.title);make(c,'div',totals(x,t));source(c,x.source,'Sulekha · '+x.page)
  }else if(kind==='projects'){
   make(c,'strong','#'+x.project+' · '+x.short_label)
   make(c,'div',t('Outlay ','അടങ്കൽ ')+money(x.outlay_INR)+t(' · Spent ',' · ചെലവ് ')+money(x.spent_INR))
   if(x.trace)action(c,t('Trace into 2026–27','തുടർപദ്ധതി പരിശോധിക്കുക'),()=>send('Follow up #'+x.project))
   if(x.officer)make(c,'div',x.officer+' · '+x.report_date)
   source(c,x.source,t('Plan p. ','പേജ് ')+x.page)
   action(c,t('Ask for records','രേഖകൾ ചോദിക്കുക'),()=>draft([x]))
  }else if(kind==='benefits'){
   make(c,'strong',ml?x.ml:x.name);make(c,'div',ml?x.who_ml:x.who)
   make(c,'div',ml?x.deadline_ml:x.deadline)
   if(x.plan)make(c,'div',t('Project total · ','പദ്ധതി തുക · ')+totals(x.plan,t))
   const det=make(c,'details','');make(det,'summary',t('Documents','രേഖകൾ'));make(det,'div',ml?x.docs_ml:x.docs)
   guide(c,x);action(c,t('Details','വിശദാംശങ്ങൾ'),()=>show({kind,rows:[x],title:ml?x.ml:x.name,note:ml?x.docs_ml:x.docs}))
  }else if(kind==='wards'||kind==='choose'){
   make(c,'strong',x.WardNumber+' · '+(ml?x.WardMal:x.Ward_Name));make(c,'div',x.member_role);make(c,'div',x.electors+t(' electors',' വോട്ടർമാർ')+' · '+t('Men ','പുരുഷൻ ')+x.roll_m+' · '+t('Women ','സ്ത്രീ ')+x.roll_f);source(c,x.profile,t('Member','അംഗം'))
   source(c,sec,t('Electoral roll','വോട്ടർ പട്ടിക'));source(c,stationURL,t('Polling stations','പോളിങ് സ്റ്റേഷനുകൾ'))
   action(c,t('Projects','പദ്ധതികൾ'),()=>send(ml?x.WardMal+' പദ്ധതികൾ':x.Ward_Name+' projects'))
  }else if(kind==='places'){make(c,'strong',x.name||x.kind);make(c,'div',x.pin_m+' m · '+t('Ward ','വാർഡ് ')+x.ward);source(c,'https://www.openstreetmap.org/'+x.osm,'OSM')}
  else if(kind==='programmes'){make(c,'strong',x[ml?2:1]);make(c,'div',x[ml?4:3]);source(c,x[5])}
  else{make(c,'strong',x.area+' · '+x.date);make(c,'div',ml?x.ml:x.finding);source(c,x.source)}
  const moreRefs=x.references?.filter(u=>![...c.querySelectorAll('a')].some(a=>a.href===u))
  if(moreRefs?.length){
   const refs=make(c,'details','');make(refs,'summary',t('More sources','കൂടുതൽ രേഖകൾ'))
   for(const u of moreRefs)source(refs,u,new URL(u).hostname+(u.includes('#page=')?' · '+u.split('#page=')[1]:''))
  }
  const contexts=Array.isArray(x.project_context)?x.project_context:[x.project_context]
  for(const ctx of contexts.filter(Boolean)){
   const w=kind==='workrecords'?x:ctx.work
   const planRow=ctx.ledger||ctx.sulekha
   if(!w?.notices.length&&!ctx.links.length&&!ctx.evidence.length&&!ctx.proposals.length&&kind!=='workrecords')continue
   const details=make(c,'details','')
   make(details,'summary',ctx.id+' · '+t('Linked records','ബന്ധപ്പെട്ട രേഖകൾ'))
   details.open=selection.length===1
   if(planRow&&['workrecords','evidence'].includes(kind)){
    make(details,'div',totals(planRow,t))
    source(details,planRow.source,(ctx.ledger?'GP':'Sulekha')+' · '+planRow.page)
   }
   if(w&&kind!=='workrecords'){
    for(const n of w.notices){
     source(details,n.source,n.window+' #'+n.serial);schedule(details,n)
     make(details,'div',t('Tender estimate ','ടെൻഡർ എസ്റ്റിമേറ്റ് ')+money(n.estimate_PAC_INR)+' · '+n.allowed_days+t(' days allowed',' ദിവസം അനുവദിച്ചു'))
    }
    if(w.reported_award)source(details,w.award_listing||w.listing,t('Reported award ','കരാർ റിപ്പോർട്ട് ')+w.reported_award)
    if(w.listing)source(details,w.listing,w.boq||w.tender_id)
   }
   if(ctx.locality?.notice_ward)make(details,'div',t('The notice specifies Ward 18.','ടെൻഡറിൽ വാർഡ് 18 എന്നാണ്.'))
   if(w?.notices.length)make(details,'div',t('Actual completion date unverified.','പൂർത്തിയായ തീയതി സ്ഥിരീകരിച്ചിട്ടില്ല.'))
   const shown=new Set()
   for(const l of ctx.links){
    if(shown.has(l.id))continue
    shown.add(l.id)
    const basis=l.basis==='shared_tender_item'?t('Same tender item','ഒരേ ടെൻഡർ ഇനം'):l.basis==='same_title'?t('Same title','അതേ പേര്'):t('Related project','സമാന പദ്ധതി')
    source(details,l.source,basis+' · '+l.id)
    if(l.spent_INR!=null)make(details,'div',totals(l,t))
    for(const n of l.related_notices||[])if(!w?.notices.some(v=>v.source===n.source&&v.serial===n.serial))source(details,n.source,l.id+' · '+n.window+' #'+n.serial)
   }
   if(ctx.links.length)make(details,'div',t('Carryover remains unconfirmed.','തുടർപദ്ധതിയാണെന്ന് സ്ഥിരീകരിച്ചിട്ടില്ല.'))
   for(const e of ctx.evidence)if(kind!=='evidence')make(details,'p',ml?e.follow_up_ml:e.follow_up)
   for(const p of ctx.proposals)make(details,'div',t('Proposal · ','നിർദേശം · ')+(ml?p.ml:p.name))
   if(ctx.number_also_used_by)make(details,'small',t('Number also used in ','ഇതേ നമ്പർ മറ്റൊരു വർഷത്തിലും ഉണ്ട് · ')+ctx.number_also_used_by)
  }
 }
 function show(r){
  prev=r;selection=r.rows||[]
  const bubble=add('');if(r.ai){make(bubble,'small',vendor+' · '+r.model);make(bubble,'p',r.ai);make(bubble,'strong',t('Sources','രേഖകൾ'))}
  make(bubble,'strong',r.title);make(bubble,'div',r.note);if(r.source!=='https://anasvakyathodi.github.io/openkodur/#data')source(bubble,r.source)
  const list=selection,kind=r.kind
  let index=0
  function group(){
   const host=bubble.querySelector('.localRecords')||bubble
   list.slice(index,index+4).forEach((x,i)=>{if(r.ai)make(bubble,'small','['+(index+i+1)+']');item(host,x,kind)});index+=4
   if(index<list.length){const more=action(host,t('More results','കൂടുതൽ ഫലങ്ങൾ')+' ('+(list.length-index)+')',()=>{more.remove();group()})}}
  group();finish(bubble);return bubble
 }
 function refine(mode){
  const a=selection
  if(mode==='docs'||mode==='deadline'){
   const x=a[0],k=(mode==='docs'?'docs':'deadline')+(ml?'_ml':'');const b=add('');make(b,'strong',ml?x.ml:x.name);make(b,'div',x[k]);guide(b,x);finish(b);return
  }
  const rows=mode==='zero'?a.filter(x=>!x.spent_INR):[...a].sort((x,y)=>y.outlay_INR-x.outlay_INR).slice(0,5)
  show({rows,kind:'projects',title:rows.length+t(' results from the last list',' ഫലങ്ങൾ മുൻ പട്ടികയിൽ നിന്ന്'),note:t('2025–26 · Recorded expenditure alone cannot confirm work status.','2025–26 · ചെലവ് മാത്രം നോക്കി പ്രവൃത്തിയുടെ നില ഉറപ്പിക്കാനാവില്ല.'),source:plan})
 }
 async function reason(){
  const x=selection.filter(r=>!r.spent_INR)
  const token=nextTurn()
  const trace=await agent.call('followup',{}).catch(()=>null)
  if(token!==turn)return
  const n=x.filter(r=>r.plan_type==='New').length
  const b=add('')
  make(b,'strong',t('2025–26 · '+n+' new, '+(x.length-n)+' spillover','2025–26 · '+n+' പുതിയത്, '+(x.length-n)+' സ്പിൽ ഓവർ'))
  make(b,'p',t('The report records no payment for these entries. It does not say why. Check tender, site measurements, bill status and any replacement project number.','ചെലവ് രേഖപ്പെടുത്തിയിട്ടില്ല. കാരണം റിപ്പോർട്ടിലില്ല. ടെൻഡർ, അളവുപുസ്തകം, ബിൽ നില, തുടർപദ്ധതി നമ്പർ എന്നിവ പരിശോധിക്കുക.'))
  if(trace)action(b,t('See 2026–27 matches','2026–27 പദ്ധതികൾ കാണുക'),()=>show({kind:'followup',rows:trace.rows.filter(r=>x.some(p=>p.project===r.project)),title:t('Possible links','സാധ്യമായ ബന്ധങ്ങൾ'),note:t('Formal carryover unconfirmed.','തുടർച്ച സ്ഥിരീകരിച്ചിട്ടില്ല.')}))
  source(b,plan,t('Expenditure report','ചെലവ് റിപ്പോർട്ട്'))
  action(b,t('Draft request for these records','അപേക്ഷ തയ്യാറാക്കുക'),()=>draft(x))
  finish(b)
 }
 function draft(a=selection){
  const year=a[0]?.year||'2025–26'
  const ids=a.map(x=>x.project).join(', ')
  const text=t('To the Secretary, Kodur Grama Panchayat\n\nPlease provide the available records for FY '+year+' projects '+ids+'. I request the sanctions, locations, work orders, relevant measurement book pages, bills, completion records and any carry-forward or cancellation decisions. Please omit personal details. Electronic copies are preferred.\n\nName / date / signature','സെക്രട്ടറി, കോഡൂർ ഗ്രാമപഞ്ചായത്ത്\n\n'+year+' വർഷത്തെ '+ids+' എന്നീ നമ്പറുകളിലുള്ള പദ്ധതികളുടെ ലഭ്യമായ അനുമതികൾ, സ്ഥലവിവരം, പ്രവൃത്തി ഉത്തരവുകൾ, അളവുപുസ്തകത്തിലെ ബന്ധപ്പെട്ട പേജുകൾ, ബില്ലുകൾ, പൂർത്തീകരണ രേഖകൾ, തുടർപദ്ധതി അല്ലെങ്കിൽ റദ്ദാക്കൽ തീരുമാനങ്ങൾ എന്നിവയുടെ പകർപ്പുകൾ വ്യക്തിവിവരങ്ങൾ ഒഴിവാക്കി ഇലക്ട്രോണിക് രൂപത്തിൽ നൽകണമെന്നപേക്ഷിക്കുന്നു.\n\nപേര് / തീയതി / ഒപ്പ്')
  const b=add('');make(b,'strong',t('Draft only · nothing sent','കരട് മാത്രം · അയച്ചിട്ടില്ല'));make(b,'p',text)
  const l=make(b,'a',t('Download draft','കരട് ഡൗൺലോഡ്')+' ↓');l.href='data:text/plain;charset=utf-8,'+encodeURIComponent(text);l.download='Kodur-request.txt';source(b,gp+'calls',t('Office','ഓഫീസ്'));finish(b)
 }
 function projectPreview(bubble,r){
  if(!['projects','sulekha'].includes(r.kind)||!r.rows?.length||r.rows.some(x=>!Number.isFinite(x.outlay_INR)||!Number.isFinite(x.spent_INR)))return
  const rows=r.rows,zero=rows.filter(x=>x.spent_INR===0)
  const total=k=>money(rows.reduce((sum,x)=>sum+x[k],0))
  const box=make(bubble,'div','','projectPreview')
  const year=r.kind==='sulekha'?rows[0].year:'2025–26'
  make(box,'strong',t(rows.length+' matching projects · '+year,year+' · '+rows.length+' പദ്ധതികൾ'))
  const numbers=make(box,'div','','projectFigures')
  for(const [label,key] of [[t('Planned','അടങ്കൽ'),'outlay_INR'],[t('Recorded spending','രേഖപ്പെടുത്തിയ ചെലവ്'),'spent_INR']]){
   const metric=make(numbers,'div','')
   make(metric,'small',label)
   make(metric,'b',total(key))
  }
  if(zero.length){
   const ids=zero.slice(0,5).map(x=>'#'+x.project).join(', ')+(zero.length>5?'…':'')
   make(box,'p',t('No spending was recorded for '+zero.length+' of these projects','ഇതിൽ '+zero.length+' പദ്ധതികൾക്ക് ചെലവ് രേഖപ്പെടുത്തിയിട്ടില്ല')+' ('+ids+').')
  }
  make(box,'small',t('Totals cover the matches shown, not a ward allocation.','ഈ തുക പൊരുത്തപ്പെട്ട പദ്ധതികളുടേത് മാത്രമാണ്. ഇത് വാർഡ് വിഹിതമല്ല.'))
  if(r.kind==='sulekha')source(box,r.source,'Sulekha')
  else source(box,plan,t('Expenditure report','ചെലവ് റിപ്പോർട്ട്'))
  return box
 }
 function callOffice(host){
  const office=D.civic.find(x=>x.id==='office')
  if(!office?.phone)return
  const tel=make(host,'a',t('Call Kodur office','പഞ്ചായത്തിൽ വിളിക്കുക')+' · '+office.phone.replace(/^(....)/,'$1 '))
  tel.href='tel:+91'+office.phone.slice(1)
  source(host,office.source,t('Office contacts','ഓഫീസ് വിവരങ്ങൾ'))
 }
 async function send(q){
  q=q.trim();if(!q||input.readOnly)return
  disclosure.open=false
  const original=q
  input.style.height=''
  const token=nextTurn()
  if(/[ഀ-ൿ]/.test(q)){ml=true;labels()}
  history.querySelector('.intro')?.remove()
  add(q,'user');input.value=''
  if(/^(hi+|hello|hey|namaskaram|ഹായ്|ഹലോ|നമസ്കാരം|നമസ്‌കാരം)[!?. ]*$/i.test(q))
   return finish(add(t('Hi! What would you like to know about Kodur? You can start with your ward or a benefit you need.','ഹായ്! കോഡൂരിനെക്കുറിച്ച് എന്താണ് അറിയേണ്ടത്? നിങ്ങളുടെ വാർഡിനെക്കുറിച്ചോ ആവശ്യമുള്ള ആനുകൂല്യത്തെക്കുറിച്ചോ ചോദിക്കാം.')))
  if(/^(thanks|thank you|nandi|നന്ദി)[!?. ]*$/i.test(q))
   return finish(add(t('You’re welcome!','സന്തോഷം!')))
  if(attached){
   if(/^(draft|letter|request records|കരട്|അപേക്ഷ)/i.test(q)&&attached.projects_2025_26)return draft(D.projects.filter(p=>attached.projects_2025_26.includes(p.project)))
  }else{
  if(ai.checked&&/^(draft|letter|request records|കരട്|അപേക്ഷ)/i.test(q)&&['followup','projects'].includes(prev?.kind)&&selection?.length)return draft()
  if(!ai.checked){
  if(selection?.length===1&&selection[0].project_context?.id&&!/\d/.test(q)&&/^(?:what about |show |its |is it |was it |when was it )?(?:the )?(?:issue date|dates?|opening date|tender|work ?order|estimate|boq|completion|completed|award|തീയതി|ടെൻഡർ|എസ്റ്റിമേറ്റ്|കരാർ|പൂർത്തിയാ)/i.test(q))q=selection[0].project_context.id+' '+q
  if(prev?.kind==='followup'&&/^(draft|letter|request records|കരട്|അപേക്ഷ)/i.test(q))return draft()
  if(prev?.kind==='projects'&&selection.length){
   if(/^(why|why zero|why is it zero|എന്തുകൊണ്ട്|കാരണം|എന്താണ് കാരണം)[?!. ]*$/i.test(q)&&selection.some(r=>!r.spent_INR))return reason()
   if(/^(draft|letter|request records|കരട്|അപേക്ഷ)/i.test(q))return draft()
   if(/^(zero|only zero|പൂജ്യം|ചെലവ് പൂജ്യം|which of these.*zero)/i.test(q))return refine('zero')
   if(/^(largest|highest|കൂടിയ|ഏറ്റവും)/i.test(q))return refine('largest')
   if(/^(how much( was spent| was spent on these| in total)?|total( spent| spending)?|ആകെ( എത്ര)?|എത്ര ചെലവായി)[?.! ]*$/i.test(q)){
    const amount=selection.reduce((s,x)=>s+x.spent_INR,0)
    const b=add(t('Reported spent for the previous ','മുൻ പട്ടികയിലെ ')+selection.length+t(' entries · ',' എൻട്രികളുടെ രേഖപ്പെടുത്തിയ ചെലവ് · ')+money(amount)+t('. This is a sum of matches, not a ward allocation.',' . ഇത് വാർഡ് വിഹിതമല്ല.'));source(b,plan);finish(b);return
   }
  }
  if(prev?.kind==='benefits'&&selection.length===1){
   if(/^(last date|deadline|when( to apply)?|അവസാന തീയതി|എപ്പോൾ)[?.! ]*$/i.test(q))return refine('deadline')
   if(/^(which documents|what documents( do I need)?|documents|രേഖകൾ|എന്തൊക്കെ രേഖകൾ)[?.! ]*$/i.test(q))return refine('docs')
  }
  }
  if(prev?.kind==='wards'&&selection.length===1&&/^(projects|roads|issues|പദ്ധതികൾ|റോഡുകൾ|പരാതികൾ)[? ]*$/i.test(q))q=selection[0].Ward_Name+' '+q
  }
  const evidence_id=attached?.id
  const language=ml?'ml':'en'
  const turns=memory.slice()
  if(!ai.checked&&localTurn)turns.push(localTurn)
  if(!attached)q=residentQuery(followupQuery(D,q,turns))
  let local
  const refersBack=/^(?:athil|athinte|ithil|avayil|athinu|അതിൽ|ഇതിൽ|അവയിൽ|അവയിൽപ്പെട്ട|അതിന്റെ|which of|of these|what about|zero spending only|ചെലവ് പൂജ്യം മാത്രം|largest outlays|കൂടിയ അടങ്കൽ|why zero|which documents|last date|എന്തൊക്കെ രേഖകൾ|അവസാന തീയതി)/i.test(q)
  if(!attached&&q===original&&!wardFor(D,original)&&prev?.kind==='projects'&&refersBack&&/zero|പൂജ്യ|chelavilla|ചെലവില്ല/i.test(q)){
   const rows=selection.filter(r=>r.spent_INR===0)
   local={kind:'projects',rows,source:plan,title:rows.length+t(' with zero recorded spending',' പദ്ധതികളിൽ ചെലവ് പൂജ്യം'),note:t('2025–26 · No official reason verified.','2025–26 · ഔദ്യോഗിക കാരണം ലഭ്യമല്ല.')}
  }else if(!attached&&prev?.kind==='projects'&&/^(largest outlays|കൂടിയ അടങ്കൽ)/i.test(q)){
   local={...prev,rows:[...selection].sort((a,b)=>b.outlay_INR-a.outlay_INR).slice(0,5),title:t('Largest outlays','കൂടിയ അടങ്കൽ')}
  }else if(!attached&&q===original&&prev?.kind==='benefits'&&selection?.length===1&&refersBack){
   q=selection[0].name+' '+q
  }
  try{local??=await agent.answer(q,language,evidence_id)}
  catch{
   connected=false;labels()
   try{local=ask(D,q,language,evidence_id)}
   catch{local={rows:[],title:t('Could not search the records. Please reload.','രേഖകൾ തിരയാനായില്ല. പേജ് വീണ്ടും തുറക്കുക.')}}
  }
  if(token!==turn)return
  localTurn={question:original,context:q+' · '+local.kind}
  const fast=!attached&&residentReply(D,original,q,local,language)
  const bubble=show(local)
  const online=endpoint&&ai.checked&&shareable(original)&&local.kind!=='suggestions'
  if(!online&&!fast)return
  const entry={question:original,context:[q,local.kind,local.title,...(local.rows||[]).slice(0,12).map(x=>x.project?'#'+x.project:x.Ward_Name||x.name||'')].join(' ').slice(0,220)}
  if(online)memory.push(entry)
  if(memory.length>5)memory.shift()
  if(local.unmatched||local.kind==='choose')return
  const records=document.createElement('details')
  records.className='localRecords'
  make(records,'summary',t('View local records','പ്രാദേശിക രേഖകൾ കാണുക')+' ('+local.rows.length+')')
  while(bubble.firstChild)records.append(bubble.firstChild)
  if(local.rows.length)bubble.append(records)
  if(fast){
   entry.answer=fast.ai.slice(0,235)
   entry.lookup={name:'ask',arguments:{query:q}}
   localTurn.lookup=entry.lookup
   const prose=make(bubble,'p',fast.ai.replace(/ \[1\]$/,''),'reply')
   bubble.prepend(prose)
   const actions=make(bubble,'div','','nextActions')
   if(fast.action==='complaint'){
    const pdf=make(actions,'button',t('Prepare complaint PDF','പരാതി PDF തയ്യാറാക്കുക'))
    pdf.dataset.complaint=''
    pdf.dataset.lang=language
    if(brokenLight(original))pdf.dataset.issue=t('The streetlight is not working.','സ്ട്രീറ്റ് ലൈറ്റ് കത്തുന്നില്ല.')
    const place=wardFor(D,original)
    if(place)pdf.dataset.place=ml?place.WardMal:place.Ward_Name
    source(actions,fast.urls[0],'K-SMART')
   }else if(fast.action==='member')source(actions,fast.urls[0],t('Member profile','അംഗത്തിന്റെ പേജ്'))
   else if(fast.action==='works'){
    action(actions,t('Request records','രേഖകൾ ചോദിക്കാം'),()=>draft(local.rows))
    source(actions,fast.urls[0],t('View report','റിപ്പോർട്ട് കാണുക'))
   }else if(fast.action==='ward'){
    action(actions,t('Ward member','വാർഡ് അംഗം'),()=>send(local.rows[0].Ward_Name+' member phone number'))
    action(actions,t('Projects','പദ്ധതികൾ'),()=>send(local.rows[0].Ward_Name+' projects'))
    source(actions,fast.urls[0],t('Ward directory','വാർഡ് പട്ടിക'))
   }
   else source(actions,fast.urls[0],t('Official guide','മാർഗരേഖ'))
   if(!['works','ward'].includes(fast.action)&&!(fast.action==='benefit'&&!local.rows[0].office?.startsWith('Kodur')))callOffice(actions)
   if(local.rows.length)bubble.append(records)
   suggest.replaceChildren()
   anchor(bubble)
   return
  }
  const preview=!/compare|versus|vs\b|താരതമ്യ/i.test(original)&&projectPreview(bubble,local)
  if(preview){
   bubble.prepend(preview)
   entry.answer=preview.innerText.slice(0,235)
   anchor(bubble)
   // A direct list request is already answered by the on-device MCP ledger.
   if(!attached&&simpleList(D,original))return
  }
  const status=make(bubble,'small',preview?t('Preparing an explanation…','വിശദീകരണം തയ്യാറാക്കുന്നു…'):t('Checking public records…','രേഖകൾ പരിശോധിക്കുന്നു…'),'thinking')
  if(preview)preview.after(status)
  else bubble.prepend(status)
  anchor(bubble)
  const initialScroll=history.scrollTop
  const ctrl=new AbortController()
  pending=ctrl
  stop.hidden=false
  const timer=setTimeout(()=>ctrl.abort(),18000)
  const help=setTimeout(()=>{if(token===turn&&local.rows.length&&!preview&&!records.open){records.open=true;status.textContent=t('Here are the matches while I check.','പരിശോധിക്കുന്നതിനിടെ ഈ രേഖകൾ നോക്കാം.')}},3500)
  let done=false,unverified=false,retryAfter=0
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({provider,query:original,language,evidence_id,history:turns}),signal:ctrl.signal})
   if(response.status===429)retryAfter=Number((await response.json()).retryAfter)||60
   const result=response.ok?await response.json():null
   unverified=response.ok&&!result?.ai
   if(token!==turn||!ai.checked||prev!==local||!result?.ai||!result.sources?.length)return
   entry.lookup=result.sources[0].lookup
   entry.answer=result.ai.slice(0,235)
   entry.context=(q+' · '+result.sources.map(x=>x.kind+' '+x.title+' '+(x.query||'')).join(' · ')).slice(0,220)
   status.remove()
   if(preview)preview.remove()
   records.remove()
   const prose=make(bubble,'p','','reply')
   for(const part of result.ai.split(/(\[\d+\])/)){
    const group=result.sources[Number(part.slice(1,-1))-1]
    if(/^\[\d+\]$/.test(part)&&group?.urls?.[0]?.startsWith('https://')){
     const cite=make(prose,'a',part,'cite')
     cite.href=group.urls[0];cite.target='_blank';cite.rel='noopener';cite.title=group.title
    }else prose.append(document.createTextNode(part))
   }
   const office=D.civic.find(x=>x.id==='office')
   if(office?.phone&&result.ai.replace(/[\s-]/g,'').includes(office.phone))callOffice(make(bubble,'div','','nextActions'))
   if(result.fallback&&result.provider==='nvidia')make(bubble,'small',t('Answered by NVIDIA while Groq is rate-limited.','Groq പരിധിയിലെത്തിയതിനാൽ NVIDIA മറുപടി നൽകി.'))
   const refs=make(bubble,'details','','sources')
   make(refs,'summary',t('Sources','ഉറവിടങ്ങൾ')+' · '+result.sources.reduce((n,x)=>n+x.urls.length,0))
   for(const g of result.sources){
    make(refs,'strong','['+g.index+'] '+g.title)
    make(refs,'small',[g.tool,g.checked].filter(Boolean).join(' · '))
    for(const [i,url] of g.urls.entries())source(refs,url,t('Record ','രേഖ ')+(i+1)+(url.includes('#page=')?' · p. '+url.split('#page=')[1]:''))
   }
   if(local.rows.length)bubble.append(records)
   done=true
   if(Math.abs(history.scrollTop-initialScroll)<8&&!records.open)anchor(bubble)
  }catch{}finally{
   if(!done&&!preview&&(!unverified||token!==turn||!ai.checked||prev!==local)){
    records.remove()
    records.firstChild.remove()
    bubble.append(...records.childNodes)
   }
   clearTimeout(help);clearTimeout(timer)
   if(pending===ctrl){pending=null;stop.hidden=true}
   if(token!==turn||!ai.checked||prev!==local)status.remove()
   else if(!done&&retryAfter){
    status.classList.remove('thinking')
    status.textContent=t('AI limit reached. Try again in '+retryAfter+' seconds.','AI പരിധിയിലെത്തി. '+retryAfter+' സെക്കൻഡ് കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.')
   }
   else if(!done&&unverified&&preview)status.remove()
   else if(!done&&unverified){
    status.remove()
    const note=make(bubble,'p',local.rows.length
     ?t('I found some related records, but I couldn’t verify a direct answer. You can check the matches below.','ബന്ധപ്പെട്ട രേഖകൾ കിട്ടി. കൃത്യമായ മറുപടി സ്ഥിരീകരിക്കാനായില്ല. താഴെയുള്ള രേഖകൾ നോക്കാം.')
     :t('I couldn’t verify that yet. Can you share the ward, project number or scheme name?','അത് ഉറപ്പിക്കാനായില്ല. വാർഡിന്റെ പേരോ പദ്ധതി നമ്പറോ ആനുകൂല്യത്തിന്റെ പേരോ പറയാമോ?'),'reply')
    bubble.prepend(note)
   }
   else if(!done){status.classList.remove('thinking');status.textContent=t('AI unavailable · Local results shown','AI വിശദീകരണം ലഭ്യമല്ല · പ്രാദേശിക ഫലങ്ങൾ കാണിക്കുന്നു')}
  }
 }
 ai.onchange=()=>{nextTurn();forget();localStorage.setItem('ok-local',ai.checked?'0':'1');labels()}
 el('#launch').onclick=()=>{if(!prev)options();if(!panel.open)panel.showModal();input.focus()}
 el('#alanguage').onclick=()=>{ml=!ml;labels();options();if(attached)pin();else if(!prev&&!input.value)welcome()}
 el('#wipe').onclick=welcome;el('#dismiss').onclick=()=>panel.close()
 el('#send').onclick=()=>{if(!input.readOnly){stopVoice();send(input.value)}}
 input.onkeydown=e=>{if(e.key==='Enter'&&!input.readOnly&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(input.value)}}
 document.addEventListener('languagechange-ok',()=>{ml=document.documentElement.lang==='ml';labels();if(attached)pin();else if(!prev&&!input.value)welcome()})
 panel.addEventListener('click',e=>{if(e.target===panel&&!panel.closest('#chatHome')){const b=panel.getBoundingClientRect();if(e.clientX<b.left||e.clientY<b.top||e.clientX>b.right||e.clientY>b.bottom)panel.close()}})
 labels();welcome();agent.ready.then(tools=>{connected=['ask','followup','sulekha'].every(k=>tools.includes(k));labels()}).catch(()=>{el('#privacy').textContent='MCP unavailable'})
}
