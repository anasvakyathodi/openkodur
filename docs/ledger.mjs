import {money} from './engine.mjs'
const translations={'Assistant Engineer':'അസിസ്റ്റന്റ് എൻജിനീയർ','Assistant Secretary':'അസിസ്റ്റന്റ് സെക്രട്ടറി','Panchayat Secretary':'പഞ്ചായത്ത് സെക്രട്ടറി','Agriculture Officer':'കൃഷി ഓഫീസർ','Veterinary Surgeon':'വെറ്ററിനറി സർജൻ','Medical Officer · PHC/CHC':'മെഡിക്കൽ ഓഫീസർ · PHC/CHC','Medical Officer · Ayurveda':'മെഡിക്കൽ ഓഫീസർ · ആയുർവേദം','Medical Officer · Homoeopathy':'മെഡിക്കൽ ഓഫീസർ · ഹോമിയോ','Fisheries Sub Inspector':'ഫിഷറീസ് സബ് ഇൻസ്പെക്ടർ','Village Extension Officer':'വില്ലേജ് എക്സ്റ്റൻഷൻ ഓഫീസർ','ICDS Supervisor':'ഐസിഡിഎസ് സൂപ്പർവൈസർ','Headmaster':'ഹെഡ്മാസ്റ്റർ','Dairy Farm Instructor':'ഡയറി ഫാം ഇൻസ്ട്രക്ടർ','Road maintenance':'റോഡ് സംരക്ഷണം','Non-road maintenance':'റോഡിതര സംരക്ഷണം','Finance Commission':'ധനകാര്യ കമ്മീഷൻ','Development · general':'വികസന ഫണ്ട് · ജനറൽ','Own revenue':'തനത് ഫണ്ട്','Central share':'കേന്ദ്ര വിഹിതം','State share':'സംസ്ഥാന വിഹിതം','Block panchayat':'ബ്ലോക്ക് പഞ്ചായത്ത്','District panchayat':'ജില്ലാ പഞ്ചായത്ത്','Other':'മറ്റുള്ളവ','Unreconciled in report':'ഇനം വ്യക്തമല്ല','Special Component Plan':'പട്ടികജാതി ഉപപദ്ധതി'}
import {workPanel} from './works.mjs'
export function ledger({D,top,out,esc,t,link,exportRows}){
 const tr=k=>esc(t(k,translations[k]||k))
 const old=D.sulekha.filter(x=>x.year==='2025-2026')
 const items=D.projects.map(x=>({...x,year:'2025–26',title:old.find(y=>y.project===x.project)?.title||'',trace:D.followup.find(y=>y.project===x.project)}))
 const current=D.sulekha.filter(x=>x.year==='2026-2027').map(x=>({...x,year:'2026–27',short_label:items.find(y=>y.title===x.title)?.short_label||''}))
 const records=new Map(D.workrecords.map(w=>[w.year.slice(2,4)+'/'+w.project,w]))
 for(const x of [...items,...current])x.work=records.get(x.year.slice(2,4)+'/'+x.project)
 const additional=[...old.filter(x=>!items.some(y=>y.project===x.project)).map(x=>({...x,year:'2025–26',work:records.get('25/'+x.project)})),
 ...D.workrecords.filter(w=>w.register==='Tender only').map(w=>({year:'2026–27',project:w.project,title:w.title,work:w}))]
 const options=(list)=>list.map(([k,v])=>'<option value="'+esc(k)+'">'+v+'</option>').join('')
 const select=(id,label,list)=>'<label>'+label+'<select id="'+id+'">'+options(list)+'</select></label>'
 const unique=values=>[...new Set(values.filter(Boolean))].sort().map(x=>[x,tr(x)])
 const all=['',t('All','എല്ലാം')]
 top.innerHTML='<h1>'+t('Projects & spending','പദ്ധതികളും ചെലവും')+'</h1><div class="ledgerBar">'+select('fy',t('Financial year','സാമ്പത്തിക വർഷം'),[['25','2025–26'],['26','2026–27']])+'<label>'+t('Search','തിരയുക')+'<input id="filter" type="search" placeholder="'+t('Name, place or project ID','പേര്, സ്ഥലം, നമ്പർ')+'"></label>'+select('sort',t('Sort by','ക്രമം'),[['default',t('Report order','റിപ്പോർട്ട് ക്രമം')],['id',t('Project number','പദ്ധതി നമ്പർ')],['high',t('Highest outlay','കൂടിയ അടങ്കൽ')],['spent',t('Highest spending','കൂടിയ ചെലവ്')],['low',t('Lowest spending','കുറഞ്ഞ ചെലവ്')],['gap',t('Largest difference','കൂടിയ വ്യത്യാസം')],['name',t('Name','പേര്')]])+'</div><details class="ledgerFilters"><summary>'+t('Filters','ഫിൽട്ടറുകൾ')+' <span id="applied"></span></summary><div class="ledgerBar">'+select('spending',t('Spending','ചെലവ്'),[all,['zero',t('Zero','പൂജ്യം')],['some',t('Partly spent','ഭാഗികം')],['full',t('Fully spent','മുഴുവൻ')],['over',t('Above outlay','അടങ്കലിൽ കൂടുതൽ')]])+select('officer',t('Implementing officer','നിർവഹണ ഉദ്യോഗസ്ഥൻ'),[all,...unique(items.map(x=>x.officer))])+select('fund',t('Fund','ഫണ്ട്'),[all,...unique(items.flatMap(x=>x.funds?.map(f=>f.name)||[]))])+select('type',t('Type','തരം'),[all,['New',t('New','പുതിയത്')],['SO',t('Spillover','സ്പിൽ ഓവർ')]])+'<button id="clearLedger">'+t('Reset','മായ്ക്കുക')+'</button></div></details><p id="period"></p>'
 top.innerHTML+='<div class="workTools">'+select('docs',t('Work records','പ്രവൃത്തി രേഖകൾ'),[all,['notice',t('Official tender notice','ഔദ്യോഗിക ടെൻഡർ')],['award',t('Reported award','കരാർ റിപ്പോർട്ട്')],['boq',t('Bill of quantities reference','ബി.ഒ.ക്യു. നമ്പർ')],['missing',t('No linked notice','ടെൻഡർ ലഭ്യമല്ല')],['extra',t('Outside this list','പട്ടികയ്ക്ക് പുറത്ത്')]])+'<a href="data/workrecords.csv" download>'+t('All work records','എല്ലാ പ്രവൃത്തി രേഖകളും')+' · CSV ↓</a></div><p id="workNote"></p>'
 const el=id=>document.getElementById(id),val=id=>el(id).value
 let list=[]
 function row(x){
  const trace=x.trace
  const details=[x.title&&x.short_label?'<p>'+esc(t(x.title,x.short_label))+'</p>':'',x.officer?'<b>'+tr(x.officer)+'</b> · '+(x.plan_type==='New'?t('New','പുതിയത്'):t('Spillover','സ്പിൽ ഓവർ')):'',
  ...(x.funds||[]).map(f=>'<div class="fundRow">'+tr(f.name)+'<br>'+money(f.outlay_INR)+t(' planned · ',' അടങ്കൽ · ')+money(f.spent_INR)+t(' spent',' ചെലവ്')+'</div>'),
  workPanel(x.work,t,esc,link),
  trace?'<p>'+t('2026–27 leads · carryover unconfirmed','2026–27 സാമ്യം · തുടർച്ച സ്ഥിരീകരിച്ചിട്ടില്ല')+' '+(trace.matches.map(m=>'#'+m.project).join(', ')||'—')+' '+esc(t(trace.note,trace.note_ml))+'</p>'+trace.links.map(u=>link(u,t('Tender listing','ടെൻഡർ'))).join(' · '):'',
  x.source?'<p>'+link(x.source,(x.report_date?'PDF':'Sulekha')+' · '+t('page ','പേജ് ')+x.page)+'</p>':''].join('')
  const text=t(x.short_label||x.title,x.title||x.short_label)
  return '<details class="projectRow"><summary><span class="pid">#'+x.project+'</span><strong>'+esc(text)+(x.work?.notices.length?'<small>'+t('Tender notice','ടെൻഡർ')+' ↗</small>':'')+'</strong>'+(x.source?'<span><small>'+t('Outlay','അടങ്കൽ')+'</small>'+money(x.outlay_INR)+'</span><span><small>'+t('Spent','ചെലവ്')+'</small>'+money(x.spent_INR)+'</span>':'<span>'+t('Tender only','ടെൻഡർ മാത്രം')+'</span>')+'</summary><div class="projectInfo">'+details+'</div></details>'
 }
 let limit
 function draw(){
  const first=val('fy')==='25',q=val('filter').normalize().trim().toLowerCase().replace(/^#/,'').replace(/valiyad[u]?/g,'വലിയാട')
  const mode=val('docs'),extra=mode==='extra'
  el('docs').lastElementChild.textContent=first?t('Sulekha only · 7','സുലേഖ മാത്രം · 7'):t('Tender only · 24','ടെൻഡർ മാത്രം · 24')
  el('period').hidden=extra
  el('workNote').textContent=extra?(first?t('Sulekha entries absent from the expense PDF.','ചെലവ് റിപ്പോർട്ടിൽ ഉൾപ്പെടാത്ത സുലേഖ പദ്ധതികൾ.'):t('Tender references absent from the reviewed plan list. Excluded from totals.','പരിശോധിച്ച പദ്ധതി പട്ടികയിൽ ഇല്ലാത്ത ടെൻഡറുകൾ. ആകെ തുകയിൽ ഉൾപ്പെടുത്തിയിട്ടില്ല.')):t('Reviewed 1 Jan 2027. Tender amounts and time limits do not establish final costs or completion.','പരിശോധന 1 ജനുവരി 2027. ടെൻഡർ തുകയും കാലാവധിയും കൊണ്ട് അന്തിമ ചെലവോ പൂർത്തീകരണമോ ഉറപ്പിക്കാനാവില്ല.')
  el('spending').parentElement.hidden=extra&&!first
  if(extra&&!first){el('spending').value='';if(!['id','name'].includes(val('sort')))el('sort').value='default'}
  for(const opt of el('sort').options)opt.disabled=extra&&!first&&!['default','id','name'].includes(opt.value)
  for(const id of ['fund','type','officer']){el(id).parentElement.hidden=!first||extra;if(!first||extra)el(id).value=''}
  el('applied').textContent=['spending','fund','type','officer'].filter(id=>val(id)).length||''
  el('period').textContent=first?t('Report dated 13 May 2026 · Tap a project for funding and sources.','റിപ്പോർട്ട് 13 മേയ് 2026 · ഫണ്ടും രേഖകളും കാണാൻ പദ്ധതി തുറക്കുക.'):t('Sulekha checked ','സുലേഖ പരിശോധിച്ചത് ')+D.status.checks['Sulekha 2026–27'].checked.slice(0,10)+t(' · No project dates, officers or funding breakdown in this list. Search original Malayalam titles or numbers.',' · ഈ പട്ടികയിൽ തീയതി, ഉദ്യോഗസ്ഥർ, ഫണ്ട് വിഭജനം എന്നിവയില്ല. മലയാളം പേരോ നമ്പറോ തിരയുക.')
  list=(extra?additional.filter(x=>x.year===(first?'2025–26':'2026–27')):first?items:current).filter(x=>{
   if(mode==='notice'&&!x.work?.notices.length||mode==='award'&&!x.work?.reported_award||mode==='boq'&&!x.work?.boq||mode==='missing'&&x.work?.notices.length)return false
   const a=x.outlay_INR,b=x.spent_INR
   return (!q||String(x.project)===q||!/^\d+$/.test(q)&&[x.title,x.short_label,x.work?.tender_id,x.work?.boq,...(x.work?.notices||[]).map(n=>n.window)].join(' ').normalize().toLowerCase().replace(/valiyad[u]?/g,'വലിയാട').includes(q))&&(!val('officer')||x.officer===val('officer'))&&(!val('fund')||x.funds?.some(f=>f.name===val('fund')))&&(!val('type')||x.plan_type===val('type'))&&(!val('spending')||({zero:b===0,some:b>0&&b<a,full:b>0&&a===b,over:b>a})[val('spending')])
  })
  const cmp={id:(a,b)=>a.project-b.project,high:(a,b)=>b.outlay_INR-a.outlay_INR,spent:(a,b)=>b.spent_INR-a.spent_INR,low:(a,b)=>a.spent_INR-b.spent_INR,gap:(a,b)=>(b.outlay_INR-b.spent_INR)-(a.outlay_INR-a.spent_INR),name:(a,b)=>(t(a.short_label,a.title)||a.title).localeCompare(t(b.short_label,b.title)||b.title)}
  if(cmp[val('sort')])list.sort(cmp[val('sort')])
  exportRows(list)
  out.innerHTML='<div class="flex"><strong>'+list.length+t(' projects',' പദ്ധതികൾ')+'</strong><button id="export">'+t('Download results','ഡൗൺലോഡ്')+' ↓</button></div><div id="projectList"></div><button id="moreRows">'+t('Show more','കൂടുതൽ കാണുക')+'</button>'
  limit=0
  function more(){el('projectList').insertAdjacentHTML('beforeend',list.slice(limit,limit+25).map(row).join(''));limit+=25;el('moreRows').hidden=limit>=list.length}
  el('moreRows').onclick=more;more()
 }
 top.querySelectorAll('select,input').forEach(e=>e.oninput=draw)
 el('clearLedger').onclick=()=>{for(const id of ['docs','filter','officer','type','fund','spending'])el(id).value='';el('sort').value='default';draw()}
 draw()
}
