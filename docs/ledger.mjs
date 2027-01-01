import {money} from './engine.mjs'
const translations={'Assistant Engineer':'അസിസ്റ്റന്റ് എൻജിനീയർ','Assistant Secretary':'അസിസ്റ്റന്റ് സെക്രട്ടറി','Panchayat Secretary':'പഞ്ചായത്ത് സെക്രട്ടറി','Agriculture Officer':'കൃഷി ഓഫീസർ','Veterinary Surgeon':'വെറ്ററിനറി സർജൻ','Medical Officer · PHC/CHC':'മെഡിക്കൽ ഓഫീസർ · PHC/CHC','Medical Officer · Ayurveda':'മെഡിക്കൽ ഓഫീസർ · ആയുർവേദം','Medical Officer · Homoeopathy':'മെഡിക്കൽ ഓഫീസർ · ഹോമിയോ','Fisheries Sub Inspector':'ഫിഷറീസ് സബ് ഇൻസ്പെക്ടർ','Village Extension Officer':'വില്ലേജ് എക്സ്റ്റൻഷൻ ഓഫീസർ','ICDS Supervisor':'ഐസിഡിഎസ് സൂപ്പർവൈസർ','Headmaster':'ഹെഡ്മാസ്റ്റർ','Dairy Farm Instructor':'ഡയറി ഫാം ഇൻസ്ട്രക്ടർ','Road maintenance':'റോഡ് സംരക്ഷണം','Non-road maintenance':'റോഡിതര സംരക്ഷണം','Finance Commission':'ധനകാര്യ കമ്മീഷൻ','Development · general':'വികസന ഫണ്ട് · ജനറൽ','Own revenue':'തനത് ഫണ്ട്','Central share':'കേന്ദ്ര വിഹിതം','State share':'സംസ്ഥാന വിഹിതം','Block panchayat':'ബ്ലോക്ക് പഞ്ചായത്ത്','District panchayat':'ജില്ലാ പഞ്ചായത്ത്','Other':'മറ്റുള്ളവ','Unreconciled in report':'ഇനം വ്യക്തമല്ല','Special Component Plan':'പട്ടികജാതി ഉപപദ്ധതി'}
const dates={298:'25 May 2026',172:'13 Feb 2026',345:'13 Feb 2026',371:'3 Mar 2026'}
export function ledger({D,top,out,esc,t,link,exportRows}){
 const tr=k=>esc(t(k,translations[k]||k))
 const old=D.sulekha.filter(x=>x.year==='2025-2026')
 const items=D.projects.map(x=>({...x,year:'2025–26',title:old.find(y=>y.project===x.project)?.title||'',trace:D.followup.find(y=>y.project===x.project)}))
 const current=D.sulekha.filter(x=>x.year==='2026-2027').map(x=>({...x,year:'2026–27',short_label:items.find(y=>y.title===x.title)?.short_label||''}))
 const options=(list)=>list.map(([k,v])=>'<option value="'+esc(k)+'">'+v+'</option>').join('')
 const select=(id,label,list)=>'<label>'+label+'<select id="'+id+'">'+options(list)+'</select></label>'
 const unique=values=>[...new Set(values.filter(Boolean))].sort().map(x=>[x,tr(x)])
 const all=['',t('All','എല്ലാം')]
 top.innerHTML='<h1>'+t('Projects & spending','പദ്ധതികളും ചെലവും')+'</h1><div class="ledgerBar">'+select('fy',t('Financial year','സാമ്പത്തിക വർഷം'),[['25','2025–26'],['26','2026–27']])+'<label>'+t('Search','തിരയുക')+'<input id="filter" type="search" placeholder="'+t('Name, place or project ID','പേര്, സ്ഥലം, നമ്പർ')+'"></label>'+select('sort',t('Sort by','ക്രമം'),[['default',t('Report order','റിപ്പോർട്ട് ക്രമം')],['id',t('Project number','പദ്ധതി നമ്പർ')],['high',t('Highest outlay','കൂടിയ അടങ്കൽ')],['spent',t('Highest spending','കൂടിയ ചെലവ്')],['low',t('Lowest spending','കുറഞ്ഞ ചെലവ്')],['gap',t('Largest difference','കൂടിയ വ്യത്യാസം')],['name',t('Name','പേര്')]])+'</div><details class="ledgerFilters"><summary>'+t('Filters','ഫിൽട്ടറുകൾ')+' <span id="applied"></span></summary><div class="ledgerBar">'+select('spending',t('Spending','ചെലവ്'),[all,['zero',t('Zero','പൂജ്യം')],['some',t('Partly spent','ഭാഗികം')],['full',t('Fully spent','മുഴുവൻ')],['over',t('Above outlay','അടങ്കലിൽ കൂടുതൽ')]])+select('officer',t('Implementing officer','നിർവഹണ ഉദ്യോഗസ്ഥൻ'),[all,...unique(items.map(x=>x.officer))])+select('fund',t('Fund','ഫണ്ട്'),[all,...unique(items.flatMap(x=>x.funds?.map(f=>f.name)||[]))])+select('type',t('Type','തരം'),[all,['New',t('New','പുതിയത്')],['SO',t('Spillover','സ്പിൽ ഓവർ')]])+'<button id="clearLedger">'+t('Reset','മായ്ക്കുക')+'</button></div></details><p id="period"></p>'
 const el=id=>document.getElementById(id),val=id=>el(id).value
 let list=[]
 function row(x){
  const trace=x.trace
  const details=[x.title&&x.short_label?'<p>'+esc(t(x.title,x.short_label))+'</p>':'',x.officer?'<b>'+tr(x.officer)+'</b> · '+(x.plan_type==='New'?t('New','പുതിയത്'):t('Spillover','സ്പിൽ ഓവർ')):'',
  ...(x.funds||[]).map(f=>'<div class="fundRow">'+tr(f.name)+'<br>'+money(f.outlay_INR)+t(' planned · ',' അടങ്കൽ · ')+money(f.spent_INR)+t(' spent',' ചെലവ്')+'</div>'),
  x.report_date&&dates[x.project]?'<p>'+t('Tender published ','ടെൻഡർ പ്രസിദ്ധീകരിച്ചത് ')+dates[x.project]+'</p>':'',
  '<p>'+t('Start and completion dates unavailable. Ask for the sanction, detailed estimate, work order and measurement book.','ആരംഭവും പൂർത്തീകരണവും രേഖപ്പെടുത്തിയിട്ടില്ല. അനുമതി, എസ്റ്റിമേറ്റ്, പ്രവൃത്തി ഉത്തരവ്, അളവുപുസ്തകം എന്നിവ ചോദിക്കുക.')+'</p>',
  trace?'<p>'+t('2026–27 leads · carryover unconfirmed','2026–27 സാമ്യം · തുടർച്ച സ്ഥിരീകരിച്ചിട്ടില്ല')+' '+(trace.matches.map(m=>'#'+m.project).join(', ')||'—')+' '+esc(t(trace.note,trace.note_ml))+'</p>'+trace.links.map(u=>link(u,t('Tender listing','ടെൻഡർ'))).join(' · '):'',
  '<p>'+link(x.source,(x.report_date?'PDF':'Sulekha')+' · '+t('page ','പേജ് ')+x.page)+'</p>'].join('')
  const text=t(x.short_label||x.title,x.title||x.short_label)
  return '<details class="projectRow"><summary><span class="pid">#'+x.project+'</span><strong>'+esc(text)+'</strong><span><small>'+t('Outlay','അടങ്കൽ')+'</small>'+money(x.outlay_INR)+'</span><span><small>'+t('Spent','ചെലവ്')+'</small>'+money(x.spent_INR)+'</span></summary><div class="projectInfo">'+details+'</div></details>'
 }
 let limit
 function draw(){
  const first=val('fy')==='25',q=val('filter').normalize().trim().toLowerCase().replace(/^#/,'').replace(/valiyad[u]?/g,'വലിയാട')
  for(const id of ['fund','type','officer']){el(id).parentElement.hidden=!first;if(!first)el(id).value=''}
  el('applied').textContent=['spending','fund','type','officer'].filter(id=>val(id)).length||''
  el('period').textContent=first?t('Report dated 13 May 2026 · Tap a project for funding and sources.','റിപ്പോർട്ട് 13 മേയ് 2026 · ഫണ്ടും രേഖകളും കാണാൻ പദ്ധതി തുറക്കുക.'):t('Sulekha checked ','സുലേഖ പരിശോധിച്ചത് ')+D.status.checks['Sulekha 2026–27'].checked.slice(0,10)+t(' · No project dates, officers or funding breakdown in this list. Search original Malayalam titles or numbers.',' · ഈ പട്ടികയിൽ തീയതി, ഉദ്യോഗസ്ഥർ, ഫണ്ട് വിഭജനം എന്നിവയില്ല. മലയാളം പേരോ നമ്പറോ തിരയുക.')
  list=(first?items:current).filter(x=>{
   const a=x.outlay_INR,b=x.spent_INR
   return (!q||String(x.project)===q||[x.title,x.short_label].join(' ').normalize().toLowerCase().includes(q))&&(!val('officer')||x.officer===val('officer'))&&(!val('fund')||x.funds?.some(f=>f.name===val('fund')))&&(!val('type')||x.plan_type===val('type'))&&(!val('spending')||({zero:b===0,some:b>0&&b<a,full:b>0&&a===b,over:b>a})[val('spending')])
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
 el('clearLedger').onclick=()=>{for(const id of ['filter','officer','type','fund','spending'])el(id).value='';el('sort').value='default';draw()}
 draw()
}
