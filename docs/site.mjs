import {inbox,notices} from './notices.mjs'
import {opportunities} from './engine.mjs'
import {workPanel} from './works.mjs'
import {ledger} from './ledger.mjs'
import {complaints} from './complaint.mjs'
import {benefits,icon} from './benefits.mjs'
let dispose
import {label,lines,portal,totals} from './trace.mjs'
import {mount} from './assistant.mjs'
import {ask,quality,names,money,plan,gp,sec,civicView,stationURL} from './engine.mjs'
const $=s=>document.querySelector(s),top=$('#top'),out=$('#results'),D={},esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let ml=localStorage.getItem('ok-lang')==='ml',t=(a,b)=>ml?b:a,map,rows,question=''
const link=(url,text)=>'<a rel="noopener" target="_blank" href="'+esc(url)+'">'+esc(text||t('Official source','ഔദ്യോഗിക രേഖ'))+' ↗</a>'
const btn=(text,id)=>'<button type="button" data-q="'+esc(id||text)+'">'+esc(text)+'</button>'
const title=(a,b)=>'<h2>'+t(a,b)+'</h2>'
const card=(tag,h,b)=>'<article><small>'+esc(tag)+'</small><h3>'+esc(h)+'</h3>'+b+'</article>'
const grid=txt=>'<div class=grid>'+txt+'</div>'
const field=(a,b)=>'<dt>'+a+'</dt><dd>'+esc(b)+'</dd>'
const dl=(a,b)=>'<a href="data/'+a+'" download>'+b+' ↓</a>'
const example=()=>[t('Valiyad road projects','വലിയാട്ടിലെ റോഡ് പദ്ധതികൾ'),t('Widow pension documents','വിധവാ പെൻഷൻ രേഖകൾ'),t('Projects with zero spending','ചെലവ് പൂജ്യമായ പദ്ധതികൾ')].map(x=>btn(x)).join('')
const input=()=>'<form><input type=search maxlength=240 required id=query aria-label="Ask OpenKodur" placeholder="'+t('Ask in English or Malayalam','ചോദ്യം എഴുതുക')+'" value="'+esc(question)+'"><button>'+t('Ask','ചോദിക്കുക')+' →</button></form>'
function projects(a){
 rows=a;
 return '<div class=flex><p>'+a.length+t(' entries · short English labels, original Malayalam in linked pages',' പദ്ധതികൾ · മലയാളം പേരിന് നമ്പറിൽ ക്ലിക്ക് ചെയ്യുക')+'</p><button id=export>'+t('Download results','ഡൗൺലോഡ്')+' ↓</button></div><div class=scroll><table><thead><tr><th>#</th><th>'+t('Project','പദ്ധതി')+'</th><th>'+t('Outlay','അടങ്കൽ')+'</th><th>'+t('Spent','ചെലവ്')+'</th></tr></thead><tbody>'+a.map(x=>'<tr><td>'+x.project+'</td><td>'+link(x.source,x.short_label)+'<br><small>'+(x.plan_type==='New'?t('New','പുതിയത്'):t('Spillover','സ്പിൽ ഓവർ'))+'</small></td><td>'+money(x.outlay_INR)+'</td><td>'+(x.spent_INR?money(x.spent_INR):'<span class=tag>₹0</span>')+'</td></tr>').join('')+'</tbody></table></div>'
}
function render(kind,a){
 if(kind==='workrecords')return a.map(w=>card(w.year+' #'+w.project,w.title,workPanel(w,t,esc,link))).join('')
 if(kind==='projects')return projects(a)
 if(kind==='choose')return a.map(x=>btn(ml?x.WardMal:x.Ward_Name)).join(' ')
 return grid(a.map(x=>{
 const view=civicView(kind,x,t)
 if(view)return card(view[0],view[1],(x.phone?'<a href="tel:'+esc(x.phone)+'">'+esc(x.phone)+'</a>':'')+(kind==='capabilities'?btn(view[2]):'<p>'+esc(view[2])+'</p>')+'<p>'+[...new Set([x.source,...(x.sources||[]),x.gazette])].filter(Boolean).map((u,i)=>link(u,t('Source ','രേഖ ')+(i+1))).join(' · ')+'</p>'+(x.service_url?link(x.service_url,t('Open service','സേവനം തുറക്കുക')):''))
 if(kind==='priorities')return card(t(x.scope,x.scope==='Kodur'?'കോഡൂർ':'വലിയാട്')+' · '+x.reviewed,t(x.name,x.ml),'<p>'+esc(t(x.analysis,x.analysis_ml))+'</p>'+x.sources.map((url,i)=>link(url,t('Source ','രേഖ ')+(i+1))).join(' · ')+(x.projects_2026_27.length?'<details><summary>'+t('Related 2026–27 projects','ബന്ധപ്പെട്ട 2026–27 പദ്ധതികൾ')+'</summary>'+x.projects_2026_27.map(id=>D.sulekha.find(m=>m.year==='2026-2027'&&m.project===id)).filter(Boolean).map(m=>'<p>'+link(m.source,'#'+m.project+' · '+m.title)+'<br>'+totals(m,t)+'</p>').join('')+'</details>':''))
 if(kind==='followup')return card('2025–26 #'+x.project+' · '+label(x,t),x.short_label,lines(x,t).map(line=>'<p>'+esc(line)+'</p>').join('')+link(x.source,'PDF · '+x.page)+' · '+link(portal,'Sulekha · 2025–26 p. '+x.old_page)+x.links.map((url,i)=>' · '+link(url,t('Tender ','ടെൻഡർ ')+(i+1))).join(''))
 if(kind==='sulekha')return card(x.year+' #'+x.project,x.title,'<p>'+totals(x,t)+'</p>'+link(x.source,'Sulekha · '+x.page))
 if(kind==='benefits'){
 const local=x.office.startsWith('Kodur')
 const docs=(ml?x.docs_ml:x.docs).split(/, |, | and (?=village officer|income certificate|transfer certificate)/)
 return card(local?t('Kodur Grama Panchayat','കോഡൂർ ഗ്രാമപഞ്ചായത്ത്'):t('Malappuram · Social Justice','മലപ്പുറം · സാമൂഹ്യനീതി വകുപ്പ്'),ml?x.ml:x.name,'<p>'+esc(ml?x.who_ml:x.who)+'</p><small>'+t('When to apply','അവസാന തീയതി')+'</small><div>'+esc(ml?x.deadline_ml:x.deadline)+'</div><details><summary>'+t('Document checklist','ആവശ്യമായ രേഖകൾ')+'</summary>'+docs.map(d=>'<label class=check><input type=checkbox> '+esc(d)+'</label>').join('')+'</details>'+(local?'<a class=call href="tel:+914832868756">'+t('Call','വിളിക്കുക')+' 0483 2868756</a> ':'')+link(x.source)+'<p>'+t('Checked ','പരിശോധിച്ചത് ')+x.checked+'</p>')
 }
 if(kind==='wards')return card(x.SEC,x.WardNumber+' · '+(ml?x.WardMal:x.Ward_Name),'<p>'+esc(x.member_role)+'</p><dl>'+field(t('Electors','വോട്ടർമാർ'),x.electors)+field(t('Mapped area (ha)','ഭൂപടത്തിലെ വിസ്തീർണം (ഹെക്ടർ)'),x.area_ha)+field(t('Mapped roads & paths (km)','റോഡും വഴികളും (കി.മീ.)'),x.osm_highway_km)+field(t('Polling sites','പോളിങ് കേന്ദ്രങ്ങൾ'),x.stations)+'</dl>'+link(x.profile,t('Member','അംഗം'))+' · '+link(sec,t('Electors','വോട്ടർമാർ'))+' · '+link(stationURL,t('Stations','കേന്ദ്രങ്ങൾ')))
 if(kind==='places')return card(x.kind,x.name||x.kind,'<p>'+x.pin_m+' m · '+t('Ward ','വാർഡ് ')+x.ward+'</p>'+link('https://www.openstreetmap.org/'+x.osm,'OpenStreetMap'))
 if(kind==='programmes')return card(x[0],x[ml?2:1],'<p>'+esc(x[ml?4:3])+'</p>'+link(x[5]))
 return card(x.date+' · '+x.evidence,x.area,'<p>'+esc(ml?x.ml:x.finding)+'</p>'+(ml?'<details><summary>English</summary>'+esc(x.finding+' '+x.follow_up)+'</details>':'<p>'+esc(x.follow_up)+'</p>')+'<div class="recordLinks">'+link(x.source,t('Read record','രേഖ കാണുക'))+'<button data-issue="'+esc(x.id)+'">'+icon('M21 11a9 9 0 0 1-12 8.5L3 21l1.5-5A9 9 0 1 1 21 11Z M7 10h10M7 14h6')+t('Ask about this','ചോദിക്കാം')+'</button><button data-complaint="'+esc(x.id)+'">'+t('Complaint PDF','പരാതി PDF')+'</button></div>')
 }).join(''))
}
function answer(q){
 question=q;$('#query').value=q;const r=ask(D,q,/[ഀ-ൿ]/.test(q)?'ml':ml?'ml':'en')
 const prev=ml;ml=r.language==='ml'
 out.innerHTML='<div class=panel><h2>'+esc(r.title)+'</h2><p>'+esc(r.note)+'</p>'+(r.source?link(r.source):'')+' <button id=reset>'+t('Clear','മായ്ക്കുക')+'</button></div>'+(r.kind?render(r.kind,r.rows):'')
 ml=prev
}
function page(){
 renderPage()
 document.dispatchEvent(new Event('route-ok'))
}
function renderPage(){
 dispose?.(); dispose=null
 if(map){map.remove();map=null}
 const tabs={notices:t('Opportunities & alerts','അവസരങ്ങളും അറിയിപ്പുകളും'),ask:t('Chat','ചാറ്റ്'),browse:t('Browse','തിരയാം'),services:t('Local services','പ്രാദേശിക സേവനങ്ങൾ'),finance:t('Budget & accounts','ബജറ്റും കണക്കുകളും'),benefits:t('Benefits','ആനുകൂല്യങ്ങൾ'),projects:t('Projects','പദ്ധതികൾ'),priorities:t('Priorities','മുൻഗണനകൾ'),followup:t('Zero spending','പൂജ്യം ചെലവ്'),wards:t('Ward map','വാർഡ് ഭൂപടം'),evidence:t('Issues','പ്രശ്നങ്ങൾ'),programmes:t('State & district','സംസ്ഥാനവും ജില്ലയും'),updates:t('New documents','പുതിയ രേഖകൾ'),data:t('Open data','തുറന്ന ഡാറ്റ')}
 let id=location.hash.slice(1).split('?')[0];if(!Object.hasOwn(tabs,id))id='ask'
 document.body.dataset.page=id
 document.body.classList.toggle('tracking',id==='followup'||id==='priorities')
 document.documentElement.lang=ml?'ml':'en'
 $('#language').innerHTML=icon('M2 5h12M8 2v3M4 9q2 4 7 6M12 5q-1 8-10 12M12 21l5-13 5 13M14 17h6')+t('മലയാളം','English')
 $('#launch').setAttribute('aria-label',t('Ask OpenKodur','ചോദിക്കാം'))
 $('.brand').setAttribute('data-tag',t('Independent','സ്വതന്ത്രം'))
 $('nav').innerHTML=['ask','browse'].map(k=>'<a href="#'+k+'" '+((k==='ask')===(id==='ask')?'aria-current="'+(id===k?'page':'location')+'"':'')+'>'+icon(k==='ask'?'M20 15a3 3 0 0 1-3 3H9l-6 4V6a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3ZM7 9h9M7 13h5':'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z')+tabs[k]+'</a>').join('')
 const count=inbox(D).unread.length
 if(count)$('nav a[href="#browse"]').append(' ('+count+')')
 const checkList=Object.values(D.status.checks)
 const failures=Object.values(D.status.checks).filter(x=>x.error).length
 $('footer').innerHTML='<hr><p>'+t('Independent civic project · No government affiliation. Do not enter personal details. AI sends questions and recent chat to NVIDIA. Switch it off for local search.','സ്വതന്ത്ര പൗരസംരംഭം · സർക്കാർ വെബ്സൈറ്റല്ല. വ്യക്തിവിവരങ്ങൾ നൽകരുത്. ചോദ്യവും സമീപകാല ചാറ്റും NVIDIAയ്ക്ക് അയയ്ക്കും. ലോക്കൽ തിരച്ചിലിന് AI ഓഫ് ചെയ്യുക.')+'</p>'+t('Initial snapshot ','ആദ്യ ശേഖരണം ')+D.status.snapshot+' · '+t('Latest check ','പരിശോധിച്ചത് ')+esc(D.status.checked||'—')+' · <a href="#data">'+t('Source status','രേഖകളുടെ സ്ഥിതി')+'</a>'+(failures?' <span class=tag>'+failures+t(' checks failed · previous data retained',' പരിശോധനകൾ പരാജയപ്പെട്ടു · പഴയ ഡാറ്റ നിലനിർത്തി')+'</span>':'')
 out.innerHTML='';top.innerHTML='<h1>'+tabs[id]+'</h1>'
 if(id==='notices'){notices({D,top,out,t,esc,link,render:page});return}
 if(id==='projects'){ledger({D,top,out,esc,t,link,exportRows:a=>rows=a});return}
 if(id==='priorities'){
  top.innerHTML+='<p>'+t('Independent proposals for the Grama Sabha, ranked by everyday access, urgency and existing commitments. Verify site conditions and overlap with approved works before requesting funds.','ദൈനംദിന ആവശ്യവും അടിയന്തരതയും നിലവിലെ പദ്ധതികളും പരിഗണിച്ചുള്ള ഗ്രാമസഭാ നിർദേശങ്ങൾ. ഫണ്ട് ചോദിക്കുന്നതിന് മുമ്പ് സ്ഥലവും പദ്ധതികളും പരിശോധിക്കുക.')+'</p><p>'+dl('priorities.json','JSON')+' · <a href="#wards">'+t('Ward data','വാർഡ് വിവരങ്ങൾ')+'</a> · <a href="#followup">'+t('Zero spending','പൂജ്യം ചെലവ്')+'</a></p>'
  out.innerHTML=['Valiyad','Kodur'].map(k=>title(k==='Valiyad'?'Valiyad · Ward 13':'Across Kodur',k==='Valiyad'?'വലിയാട് · വാർഡ് 13':'കോഡൂർ പഞ്ചായത്ത്')+render(id,D.priorities.filter(x=>x.scope===k))).join('')
  return
 }
 if(id==='followup'){
  const a=D.followup,exact=a.filter(x=>x.comparison==='Exact title'),paid=x=>x.matches.some(y=>y.title===x.title&&y.spent_INR>0)
  const status=D.status.checks['Sulekha 2026–27']
  const options=[[t('All 80 entries','80 പദ്ധതികളും'),()=>true],[t('Same title · spending reported','അതേ പേര് · ചെലവുണ്ട്'),x=>paid(x)],[t('Same title · still ₹0','അതേ പേര് · ചെലവ് പൂജ്യം'),x=>exact.includes(x)&&!paid(x)],[t('Related only','സാമ്യം മാത്രം'),x=>x.comparison==='Related'],[t('No clear match','വ്യക്തമായ പൊരുത്തമില്ല'),x=>!x.matches.length],[t('Tender evidence','ടെൻഡർ രേഖകൾ'),x=>x.links.length]]
  top.innerHTML+='<p>'+t('80 projects reported ₹0 in 2025–26. Of the 50 with identical Malayalam titles in 2026–27, ','2025–26 ൽ 80 പദ്ധതികളുടെ ചെലവ് പൂജ്യം. 2026–27 ൽ അതേ പേരുള്ള 50 ൽ ')+exact.filter(paid).length+t(' show later spending. Seven others have related entries and 23 have no clear match.',' എണ്ണത്തിൽ ചെലവുണ്ട്. മറ്റു 7 ന് സാമ്യമുണ്ട്. 23 ന് വ്യക്തമായ പൊരുത്തമില്ല.')+'</p><p><b>'+t('Reasons and formal carryovers remain unconfirmed.','കാരണവും തുടർച്ചയും സ്ഥിരീകരിച്ചിട്ടില്ല.')+'</b></p><details><summary>'+t('Sources, downloads and how to verify','രേഖകളും ഡൗൺലോഡുകളും പരിശോധനാ രീതിയും')+'</summary><div class=panel>'+t('A title can recur. ₹0 alone cannot establish whether work started. Ask for the revised project ID, signed order, measurements and bill register.','ഔദ്യോഗിക കാരണമോ തുടർച്ചയോ സ്ഥിരീകരിച്ചിട്ടില്ല. പേര് ആവർത്തിക്കാം. ചെലവ് പൂജ്യമാണെങ്കിലും പ്രവൃത്തി തുടങ്ങിയിട്ടുണ്ടാകാം. പുതിയ നമ്പർ, ഉത്തരവ്, അളവുപുസ്തകം, ബിൽ രജിസ്റ്റർ എന്നിവ ചോദിക്കുക.')+'<p>'+link(portal,'Sulekha')+' · '+t('Select year → Grama Panchayat → Malappuram → Kodur.','വർഷം → ഗ്രാമപഞ്ചായത്ത് → മലപ്പുറം → കോഡൂർ.')+'</p>'+dl('followup.csv','CSV')+' · '+dl('sulekha.json','Sulekha JSON')+' · <a href="sources.txt">'+t('Method','രീതി')+'</a></div><p>'+t('Matches reviewed 1 Jan 2027 · Figures checked ','പൊരുത്തം പരിശോധിച്ചത് 1 ജനുവരി 2027 · തുക പരിശോധിച്ചത് ')+esc(new Date(status.checked).toLocaleString(ml?'ml-IN':'en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}))+' IST'+(status.error?' · '+esc(status.error):'')+(status.review?t(' · New records awaiting review',' · പുതിയ രേഖകൾ പരിശോധനയിലാണ്'):'')+'</p></details><div class=flex><input id=filter type=search aria-label="Search" placeholder="'+t('Place or project ID','സ്ഥലം അല്ലെങ്കിൽ നമ്പർ')+'"><select id=match aria-label="Match">'+options.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')+'</select></div>'
  function update(){
   const q=$('#filter').value.trim().toLowerCase().replace(/^#/,'')
   const found=a.filter(x=>options[$('#match').value][1](x)&&(/^\d+$/.test(q)?[x,...x.matches].some(r=>r.project===+q):[x.short_label,x.title,...x.matches.map(r=>r.title)].join(' ').toLowerCase().includes(q)))
   out.innerHTML='<p>'+found.length+t(' of 80 projects match',' / 80 പദ്ധതികൾ')+'</p>'+render('followup',found)
  }
  $('#filter').oninput=$('#match').onchange=update;update();return
 }
 if(id==='ask'){
  top.innerHTML='<div id="chatHome"></div>'
  return
 }
 if(id==='browse'){
  const groups=[[t('Everyday help','ദൈനംദിന സഹായം'),['notices','benefits','services','complaint','programmes']],[t('My neighbourhood','എന്റെ നാട്'),['wards','evidence','priorities']],[t('Public money','പൊതുപണം'),['projects','finance','followup']],[t('Sources','ഉറവിടങ്ങൾ'),['updates','data']]]
  top.innerHTML='<h1>'+t('Explore Kodur','കോഡൂരിനെ അറിയാം')+'</h1><input id="findTopic" type="search" placeholder="'+t('Find a topic','വിഷയം തിരയുക')+'" aria-label="'+tabs.browse+'">'
  const draw=()=>{
   const term=$('#findTopic').value.trim().toLowerCase()
   out.innerHTML=groups.map(([heading,keys])=>{
    const items=keys.filter(k=>[heading,tabs[k],k,({services:'water schools health akshaya ജലം സ്കൂൾ അക്ഷയ',benefits:'pension പെൻഷൻ',complaint:'pdf പരാതി',finance:'budget accounts ബജറ്റ്',wards:'voters വോട്ടർമാർ'})[k]].join(' ').toLowerCase().includes(term))
    return items.length?'<section><h2>'+heading+'</h2>'+items.map(k=>k==='complaint'?'<button data-complaint="">'+t('Prepare complaint PDF','പരാതി PDF തയ്യാറാക്കുക')+' <span>→</span></button>':'<a href="#'+k+'">'+tabs[k]+(k==='notices'&&count?' ('+count+')':'')+' <span>→</span></a>').join('')+'</section>':''
   }).join('')||'<p>'+t('No topic found.','വിഷയം കണ്ടെത്തിയില്ല.')+' <a href="#ask">'+tabs.ask+' →</a></p>'
  }
  $('#findTopic').oninput=draw;draw();return
 }
 if(id==='finance'||id==='services'){
  const finance=id==='finance'
  top.innerHTML+=(finance?'<p>'+t('Budget figures are estimates. Accounts reflect a different year. A zero estimate alone cannot establish cancellation.','ബജറ്റ് തുകകൾ പ്രതീക്ഷിതമാണ്. വാർഷിക കണക്കുകൾ മറ്റൊരു വർഷത്തേതാണ്. പൂജ്യം എന്നത് പദ്ധതി റദ്ദാക്കിയതിന് തെളിവല്ല.')+'</p><select id="book" aria-label="'+tabs.finance+'"><option value="budget">'+t('Budget','ബജറ്റ്')+' · 2025–27</option><option value="accounts">'+t('Accounts','കണക്കുകൾ')+' · 2024–25</option></select>':'<p>'+t('Selected offices, schools and water works. Confirm current details with the office.','തിരഞ്ഞെടുത്ത ഓഫീസുകൾ, സ്കൂളുകൾ, ജലവിതരണ പ്രവൃത്തികൾ. നിലവിലെ സ്ഥിതി ഓഫീസിൽ ഉറപ്പാക്കുക.')+'</p>')+' <input type="search" id="findRow" aria-label="'+tabs[id]+'" placeholder="'+(finance?t('English title or code','ഇംഗ്ലീഷ് പേര് / കോഡ്'):t('Find a service','സേവനം തിരയുക'))+'">'
  function draw(limit=12){
   const kind=finance?$('#book').value:'services',term=$('#findRow').value.toLowerCase().trim()
   const matches=D[kind].filter(x=>JSON.stringify(x).toLowerCase().includes(term))
   out.innerHTML='<p>'+matches.length+t(' records',' രേഖകൾ')+'</p>'+render(kind,matches.slice(0,limit))+(matches.length>limit?'<button id="nextRows">'+t('Show more','കൂടുതൽ കാണുക')+'</button>':'')
   if($('#nextRows'))$('#nextRows').onclick=()=>draw(limit+12)
  }
  $('#findRow').oninput=()=>draw()
  if(finance)$('#book').onchange=()=>{ $('#findRow').value='';draw() }
  draw();return
 }
 if(id==='updates'){
  const items=D.status.history||[]
  const latest=items.filter(i=>!i.baseline&&i.first===D.status.checked).length
  top.innerHTML+='<div class="panel"><strong>'+latest+t(' new listings on the last check',' പുതിയ രേഖകൾ കഴിഞ്ഞ പരിശോധനയിൽ')+'</strong><br>'+esc(D.status.checked)+' · '+items.length+t(' tracked links',' രേഖകൾ')+(failures?' · '+failures+t(' checks failed',' പരിശോധനകൾ പരാജയപ്പെട്ടു'):'')+'</div>'
  top.innerHTML+='<p>'+t('Dates show when OpenKodur first found a link. The original publication date may differ. A listing alone does not update the assistant’s answers.','ലിങ്ക് ആദ്യം കണ്ടെത്തിയ തീയതിയാണ് കാണിക്കുന്നത്. പ്രസിദ്ധീകരിച്ച തീയതി വ്യത്യസ്തമാകാം. പട്ടികയിൽ ചേർത്താൽ മാത്രം മറുപടികൾ മാറില്ല.')+'</p><a href="#data">'+t('Check source status','പരിശോധനാ നില')+'</a>'
  out.innerHTML=items.map(x=>'<article class="update"><small>'+esc(x.first.slice(0,10))+' · '+(x.baseline?t('Initial list','ആദ്യ പട്ടിക'):t('New listing','പുതിയ ലിങ്ക്'))+'</small>'+link(x.url,x.name)+'<div>'+esc(x.expires?t('Listed until ','അവസാന തീയതി ')+x.expires:x.url===plan?t('Project amounts extracted','പദ്ധതി തുകകൾ ചേർത്തു'):D.evidence.some(e=>e.source.split('#')[0]===x.url)?t('Selected findings reviewed','ചില വിവരങ്ങൾ പരിശോധിച്ചു'):t('Link only','ലിങ്ക് മാത്രം'))+'</div></article>').join('')
  return
 }
 if(id==='data'){
 top.innerHTML+='<details><summary>'+t('Data coverage and gaps','വിവരങ്ങളുടെ ലഭ്യത')+'</summary>'+render('quality',quality(D))+'</details>'
 top.innerHTML+='<p>Remote MCP</p><code>https://openkodur-mcp.openkodur.workers.dev/mcp</code><br><a href="#updates">'+t('View document history','രേഖകളുടെ പട്ടിക')+' →</a>'
 out.innerHTML='<div class=panel>'+title('Public downloads','ഡൗൺലോഡുകൾ')+'<div class=chipsList>'+dl('project-mappings.json',t('Project mappings','പദ്ധതി ബന്ധങ്ങൾ')+' · JSON')+names.map(k=>dl(k+'.json',k+' · JSON')).join('')+'</div><p>'+['Buildings.geojson','Roads.geojson','Environment.geojson','Places.geojson','Landcover2021.tif','Surface_m.tif'].map(k=>dl(k,k)).join(' · ')+'</p><p>'+link('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors · ODbL')+' · '+link('https://esa-worldcover.org/en/data-access','ESA WorldCover 2021 v200 · CC BY 4.0')+' · '+link('https://registry.opendata.aws/copernicus-dem/','Copernicus GLO-30')+'</p><p>'+link('https://wardmap.ksmart.live/','K-SMART')+' · '+link(sec,'SEC')+' · '+link(gp,'Kodur GP')+' · <a href="sources.txt">Methods & licences</a></p>'+title('Connect an AI assistant','AI അസിസ്റ്റന്റുമായി ബന്ധിപ്പിക്കാൻ')+'<p>'+t('With Node.js 20+, download both files together. Set your MCP client command to node and pass the full path to openkodur.mjs as its argument. The server reads published data over HTTPS.','Node.js 20+ ഉപയോഗിക്കുക. രണ്ടു ഫയലുകളും ഒരേ ഫോൾഡറിൽ സൂക്ഷിച്ച് MCP ക്ലയന്റിൽ node കമാൻഡിനൊപ്പം openkodur.mjs ഫയലിന്റെ പൂർണ പാത നൽകുക.')+'</p><a href="openkodur.mjs" download>openkodur.mjs ↓</a> · <a href="engine.mjs" download>engine.mjs ↓</a><p><code>node /path/to/openkodur.mjs</code></p><p>Node.js 20+ · npx</p><code>npx -y github:anasvakyathodi/openkodur</code><p><a href="https://github.com/anasvakyathodi/openkodur">GitHub ↗</a></p>'+title('Source checks','പരിശോധനകൾ')+Object.entries(D.status.checks).map(([k,v])=>'<p>'+link(v.url,k)+' · '+esc(v.error||'OK')+' · '+t('Last verified ','അവസാനം പരിശോധിച്ചത് ')+esc(v.checked||'—')+' · '+t('Changed ','മാറിയത് ')+esc(v.changed||'—')+'</p>').join('')+D.status.documents.filter(x=>!x.expires||x.expires>=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'})).map(x=>'<p>'+link(x.url,x.name)+' · '+esc(x.status)+'</p>').join('')+'</div>';return
 }
 const review=checkList.some(x=>x.review)
 const {listings:current,feeds}=opportunities(D.status)
 if(id==='programmes'||id==='benefits'){
 top.innerHTML+='<a class="watchLink" href="#notices">'+tabs.notices+' →</a><section class="panel">'+title('District notices and jobs','ജില്ലാ അറിയിപ്പുകളും ജോലികളും')+
 (current.length?current.map(x=>'<p>'+link(x.url,x.name)+' · '+t('Listed end date ','അവസാന തീയതി ')+esc(x.expires)+'</p>').join(''):
 '<p>'+t('No current dated listings verified here. Check the district pages for changes.','നിലവിലെ തീയതിയുള്ള അറിയിപ്പുകൾ സ്ഥിരീകരിക്കാനായില്ല. ജില്ലാ പേജുകൾ പരിശോധിക്കുക.')+'</p>')+
 feeds.map(f=>'<p>'+link(f.url,f.name==='District jobs'?t('Recruitment','നിയമനം'):t('Announcements','അറിയിപ്പുകൾ'))+' · '+(f.fresh?t('Checked ','പരിശോധിച്ചത് '):t('Update overdue · ','പുതുക്കണം · '))+esc(f.checked?.slice(0,10)||'—')+'</p>').join('')+'</section>'
 if(review)top.innerHTML+='<p class=tag>'+t('Guide changed. Confirm details with the office before relying on checklists.','മാർഗരേഖയിൽ മാറ്റം. പുതിയ വിവരങ്ങൾ ഓഫീസിൽ ഉറപ്പാക്കുക.')+'</p>'
 }
 if(id==='benefits'){dispose=benefits({top,out,D,esc,t,link});return}
 const intro={projects:t('2025–26 · Names are search matches, not official ward allocations. Verify the Malayalam original using each number.','2025–26 · പേരുകൾ മാത്രം തിരയുന്നു. വാർഡ് വിഹിതമല്ല. നമ്പറിൽ ക്ലിക്ക് ചെയ്ത് മലയാളം രേഖ കാണുക.'),wards:t('23 wards · Valiyad was Ward 10 in 2020 and is now 13. Map centres are approximate. Select a ward to explore.','23 വാർഡുകൾ · വലിയാട് 2020ൽ പത്താം വാർഡ്, ഇപ്പോൾ പതിമൂന്നാം വാർഡ്. ഭൂപടത്തിലെ കേന്ദ്രങ്ങൾ ഏകദേശമാണ്.'),benefits:t('Check current intake with the office. Never send documents here.','അപേക്ഷ സ്വീകരിക്കുന്നുണ്ടോ എന്ന് ഓഫീസിൽ ഉറപ്പാക്കുക. രേഖകൾ ഇവിടെ നൽകരുത്.'),evidence:t('Dated findings and reported concerns. Verify whether each has been resolved.','ഓരോ റിപ്പോർട്ടിന്റെയും തീയതി നോക്കി ഇപ്പോഴത്തെ സ്ഥിതി പരിശോധിക്കുക.'),programmes:t('Check wider programmes against local records. A missing entry does not establish a service gap.','സംസ്ഥാന, ജില്ലാ പദ്ധതികൾ പ്രാദേശിക രേഖകളുമായി താരതമ്യം ചെയ്യുക. പട്ടികയിൽ ഇല്ലെന്നത് മാത്രം സേവനം ലഭ്യമല്ലെന്നതിന് തെളിവല്ല.')}
 top.innerHTML+='<p>'+intro[id]+'</p>'
 if(id==='evidence'){
  const how=ask(D,'complaint portal',ml?'ml':'en')
  top.innerHTML+='<button class="phone" data-complaint="">'+t('Prepare complaint PDF','പരാതി PDF തയ്യാറാക്കുക')+'</button><details class="filing" ><summary>'+esc(how.title)+'</summary><p>'+esc(how.note)+'</p><div class="actions">'+how.rows.map(r=>link(r[5],r[ml?2:1])).join('')+'</div></details>'
 }
 if(id==='wards'){
 const roll=D.status.checks['Ward roll'],total=D.wards.reduce((s,x)=>s+x.electors,0)
 top.innerHTML+='<details><summary>'+total.toLocaleString('en-IN')+t(' registered voters · Compare all wards',' വോട്ടർമാർ · വാർഡുകൾ താരതമ്യം ചെയ്യുക')+'</summary><p>'+t('Elector counts exclude children and unregistered residents. Last verified ','ഇത് ജനസംഖ്യയല്ല. അവസാനം പരിശോധിച്ചത് ')+esc(roll.checked)+(roll.error?t(' · Latest check failed, saved counts shown',' · പുതിയ പരിശോധന പരാജയപ്പെട്ടു'):'')+'</p>'+link(sec,t('SEC totals','തിരഞ്ഞെടുപ്പ് കമ്മീഷൻ'))+' · '+link('https://sec.kerala.gov.in/public/voters/list',t('Official voter lookup','വോട്ടർ പട്ടിക'))+' · '+dl('wards.json','JSON')+'<div class=scroll><table><thead><tr>'+[t('Ward','വാർഡ്'),t('Men','പുരുഷൻ'),t('Women','സ്ത്രീ'),t('Other','മറ്റുള്ളവർ'),t('Total','ആകെ')].map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+[...D.wards].sort((a,b)=>b.electors-a.electors).map(x=>'<tr><td>'+x.WardNumber+' · '+esc(t(x.Ward_Name,x.WardMal))+'</td><td>'+x.roll_m+'</td><td>'+x.roll_f+'</td><td>'+x.roll_other+'</td><td>'+x.electors+'</td></tr>').join('')+'</tbody></table></div></details>'

 const name=x=>ml?x.WardMal:x.Ward_Name.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase())
 top.innerHTML+='<div class="atlas"><aside class="rail"><div class="wardTools"><strong>'+t('Wards · Voters','വാർഡുകൾ · വോട്ടർമാർ')+'</strong><input id="wardSearch" type="search" placeholder="'+t('Name or number','പേരോ നമ്പറോ')+'" aria-label="'+t('Find ward','വാർഡ് തിരയുക')+'"></div><div class="wardList">'+D.wards.map(x=>'<button class="wardRow" data-ward="'+x.WardNumber+'"><span class="wardNo">'+x.WardNumber+'</span>'+esc(name(x))+'<span class="count">'+x.electors.toLocaleString('en-IN')+'</span></button>').join('')+'<p hidden id="noWard">'+t('No matching ward','വാർഡ് കണ്ടെത്താനായില്ല')+'</p></div></aside><div class="mapBox"><div class="mapBar"><select id=ward aria-label="'+t('Select ward','വാർഡ് തിരഞ്ഞെടുക്കുക')+'"><option value="">'+t('All 23 wards','എല്ലാ വാർഡുകളും')+'</option>'+D.wards.map(x=>'<option value="'+x.WardNumber+'">'+x.WardNumber+' · '+esc(name(x))+'</option>').join('')+'</select>'+link('https://wardmap.ksmart.live/',t('Official boundaries','ഔദ്യോഗിക അതിരുകൾ'))+'</div><div id=map></div><div class="mapKey"><span><i></i>'+t('Ward number','വാർഡ് നമ്പർ')+'</span><span>'+t('Approximate boundaries · Select a ward for local places','ഏകദേശ അതിരുകൾ · സ്ഥലങ്ങൾ കാണാൻ വാർഡ് തിരഞ്ഞെടുക്കുക')+'</span></div></div></div>'
 const m=map=L.map('map',{preferCanvas:false,maxZoom:19,zoomSnap:.1,scrollWheelZoom:false})
 m.attributionControl.addAttribution(link('https://github.com/madpk/kerala-ward-map','Ward data')+' · '+link('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors'))
 const bounds=new Map(),pins=L.layerGroup().addTo(m),points=L.layerGroup().addTo(m)
 const select=n=>{$('#ward').value=n;choose()}
 const colors=['#8dcab1','#d5dca2','#94cbd2','#f0ca95','#b0bce2']
 const style=i=>({color:'#518272',weight:1.4,fillColor:colors[i%5],fillOpacity:.78})
 function choose(){
  const n=+$('#ward').value,x=D.wards[n-1]
  bounds.forEach((layer,i)=>layer.setStyle(n===i?{weight:3,fillOpacity:.35,color:'#115442'}:style(i)))
  points.clearLayers();pins.clearLayers()
  if(x){
   if(bounds.has(n))m.fitBounds(bounds.get(n).getBounds(),{padding:[18,18],animate:false})
   else m.setView(x.center,16)
   D.places.filter(p=>p.ward===n).forEach(p=>L.circleMarker([p.lat,p.lon],{radius:6,color:'#fff',weight:2,fillColor:'#115443',fillOpacity:1}).addTo(points).bindPopup(esc(p.name||p.kind)))
  }else{
   m.fitBounds(bounds.size?L.featureGroup([...bounds.values()]).getBounds():D.wards.map(x=>x.center),{padding:[18,18],animate:false})
   D.wards.forEach(p=>L.marker(p.center,{title:name(p),icon:L.divIcon({className:'wardpin',html:String(p.WardNumber),iconSize:[27,27]})}).addTo(pins).bindTooltip(esc(name(p))).on('click',()=>select(p.WardNumber)))
  }
  document.querySelectorAll('.wardRow').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.ward===n))
  out.innerHTML=x?render('wards',[x])+render('places',D.places.filter(p=>p.ward===n)):''
 }
 $('.wardList').onclick=e=>{const b=e.target.closest('[data-ward]');if(b){select(b.dataset.ward);if(innerWidth<=860)$('.mapBox').scrollIntoView()}}
 $('#wardSearch').oninput=e=>{
  const q=e.target.value.trim().toLowerCase()
  document.querySelectorAll('.wardRow').forEach((b,i)=>{const x=D.wards[i];b.hidden=!(x.Ward_Name.toLowerCase().includes(q)||x.WardMal.includes(q)||String(i+1)===q)})
  $('#noWard').hidden=!!$('.wardRow:not([hidden])')
 }
 $('#ward').onchange=choose;choose()
 fetch('data/WardShapes.geojson').then(r=>r.json()).then(data=>{
  if(map!==m)return
  L.geoJSON(data,{style:f=>style(f.properties.ward),onEachFeature:(f,l)=>{const i=f.properties.ward;bounds.set(i,l);l.bindTooltip(esc(name(D.wards[i-1]))).on('click',()=>select(i))}}).addTo(m)
  choose()
 }).catch(()=>{if(map===m)$('.mapKey').textContent=t('Shapes unavailable · showing centres','അതിരുകൾ ലഭ്യമല്ല')})
 fetch('data/Roads.geojson').then(r=>r.json()).then(x=>{if(map===m)L.geoJSON(x,{style:{weight:1.3,color:'#70887c',opacity:.7},interactive:false}).addTo(m).bringToBack()}).catch(()=>{})
 return

 }
 top.innerHTML+='<div class=flex><input id=filter type=search aria-label="Filter" placeholder="'+t('Search these records','തിരയുക')+'">'+(id==='projects'?'<label><input type=checkbox id=zero> '+t('Zero expenditure only','ചെലവ് പൂജ്യം മാത്രം')+'</label>':'')+'</div>'
 function filter(){let q=$('#filter').value.trim().toLowerCase(),a=D[id].filter(x=>(id==='projects'?(!$('#zero').checked||!x.spent_INR)&&(x.short_label.toLowerCase().includes(q.replace('വലിയാട്','valiyad'))||String(x.project)===q):Object.values(x).join(' ').toLowerCase().includes(q)));out.innerHTML=a.length?render(id,a):'<p>'+t('No matches in this list.','ഈ പട്ടികയിൽ ഫലങ്ങൾ ലഭ്യമല്ല.')+'</p>'}
 $('#filter').oninput=filter;if($('#zero'))$('#zero').onchange=filter;filter()
}
document.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.q)answer(b.dataset.q);if(b.id==='reset'){question='';page()}if(b.id==='language'){ml=!ml;localStorage.setItem('ok-lang',ml?'ml':'en')
 if(!$('#launch')){
  document.documentElement.lang=ml?'ml':'en'
  b.textContent=t('മലയാളം','English')
  out.textContent=t('Loading records…','രേഖകൾ ലോഡ് ചെയ്യുന്നു…')
  return
 }
 page();document.dispatchEvent(new Event('languagechange-ok'))}if(b.id==='export'){const a=document.createElement('a');a.download='kodur-'+(rows[0]?.year||'2025-26')+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}}
try{await Promise.all(names.map(async k=>{const r=await fetch('data/'+k+'.json',{cache:'no-cache'});if(!r.ok)throw Error(k);D[k]=await r.json()}));mount(D);complaints(D);window.onhashchange=()=>{page();window.scrollTo(0,0)};page()}catch(e){console.error(e);out.innerHTML='<p>Could not load records. രേഖകൾ ലഭിച്ചില്ല.</p><button id=retry>Retry · വീണ്ടും ശ്രമിക്കുക</button>';$('#retry').onclick=()=>location.reload()}
