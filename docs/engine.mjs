export const names=['projects','wards','places','benefits','programmes','evidence','status','followup','sulekha','priorities','workrecords','civic','polling_stations','elections','budget','accounts','services'];
export const sec='https://www.sec.kerala.gov.in/public/cnstncy/wd/6bf5f539-c1f4-4ae6-8a0a-a44529305447',gp='https://kodurpanchayat.lsgkerala.gov.in/en/',plan='https://cdn.web.lsgkerala.gov.in/G100605/public-files/2026-05/Report.pdf';
export const money=n=>'₹'+n.toLocaleString('en-IN');
const norm=s=>s.normalize('NFC').toLowerCase().replace(/[൦-൯]/g,x=>String(x.charCodeAt(0)-3430)).replace(/valiyaad|valiyadu|valiyath\b|വലിയാട/g,'valiyad').replaceAll('valiyad്','valiyad').replace(/\s+/g,' ').trim();
// Both the browser and Worker resolve places against the current directory.
// Older records use legacy chillu spellings and sometimes split compound names.
const localityText=s=>norm(String(s||'').replace(/വലിയാട്ട/gu,'വലിയാട')).replace(/([ണനരലളക])്‍/g,(_,c)=>'ൺൻർൽൾൿ'['ണനരലളക'.indexOf(c)]).replace(/[‌‍]/g,'').replace(/\s+/g,' ')
const aliases=new WeakMap()
export function mentionsWard(w,text){
 const s=localityText(text)
 let test=aliases.get(w)
 if(!test){
  const en=localityText(w.Ward_Name).split(/\s+/).join('[- ]*')
  const latin=new RegExp('(?:^|[^a-z])'+en+'(?:il|ile|inte|inu|le|yil|yile)?(?=$|[^a-z])')
  const ml=localityText(w.WardMal).replace(/്$/,'')
  test=v=>latin.test(v)||(!/[a-z]/i.test(ml)&&v.includes(ml))
  aliases.set(w,test)
 }
 return test(s)
}
export function wardFor(d,text){
 const s=localityText(text)
 const n=s.replace(/20\d\d[-–/](?:20)?\d\d/g,'').match(/(?:ward|വാർഡ(?:്|ു)?)\s*(?:no\.?|number|നമ്പർ|#)?\s*(\d+)\b|\b(\d{1,2})\s*(?:ാം|th|nd|st|rd)?\s*(?:ward|വാർഡ്)/)
 const named=d.wards.find(w=>mentionsWard(w,s))
 return named||n&&d.wards.find(w=>w.WardNumber===Number(n[1]||n[2]))
}
const projectWords=/projects?|padhathi|paddhathi|പദ്ധതി|പ്രോജക്ട്|പ്രോജക്റ്റ്|road|റോഡ|പണി|works?|spend|spent|chelav|ചെലവ|outlay|zero|പൂജ്യ/
export function simpleList(d,s){
 const w=wardFor(d,s)
 if(!w)return false
 const rest=localityText(s).replace(/[?.!]+$/,'').replace(localityText(w.Ward_Name),'').replace(localityText(w.WardMal),'').replace(/(?:ward|വാർഡ്)\s*#?\s*\d+/,'').trim()
 return /^(?:projects?|പദ്ധതികൾ|padhathikal|roads?|റോഡുകൾ)$/.test(rest)
}
const topics=[
['road','road|റോഡ|റോഡ്|റോഡു|റോഡ്‌','road|lane|path|interlock|resurfacing'],
['water','water|വെള്ള|ജലജീവ|കുടിവെള|vellam|jjm','water|pipeline|pipe |tap |tank|ജലജീവ'],
['light','street ?light|വിളക്ക|തെരുവു?വെളിച്ച|ലൈറ്റ്','streetlight'],
['waste','waste|garbage|മാലിന്യ|മാലിന|മാലിന്യം|haritha|maliny','waste|garbage|haritha|dumping|bio bin|mcf'],
['anganwadi','anganwa|anganva|അങ്കണവാ|അംഗനവാ|അങ്കനവാ','anganwa|childcare'],
['school','school|സ്കൂൾ|സ്‌കൂൾ|വിദ്യാല','school|education|glps|gmup'],
['health','health|hospital|clinic|ആരോഗ്യ|ആശുപത്രി','fhc|phc|fwc|health|palliative|clinic|hospital'],
['housing','housing|ലൈഫ്|വീട|ഭവന|life mission','life |house repair'],
['farm','farm|agri|കൃഷി|കാർഷിക','farm|krishi|paddy|cultivation|agro|crop'],
['drain','drain|ഓടകൾ|ഓടയുടെ|ചാൽ|തോട്','drain|canal|stream|culvert|തോട്'],
['bridge','bridge|പാലം|പാലത്ത','bridge'],
['bus','bus|ബസ്','bus|platform'],
['flood','flood|വെള്ളപ്പൊക്ക|പ്രളയ','flood'],
['scholarship','scholarship|സ്കോളർ','scholarship']];
export function civicView(kind,x,t){
 if(kind==='quality')return [t('Data coverage','വിവരങ്ങളുടെ ലഭ്യത'),t(x.name,x.ml)+' · '+x.count,t(x.info,x.info_ml)]
 if(kind==='suggestions')return [t('Possible match','സാധ്യമായ പൊരുത്തം'),x.name,t(x.info,x.info_ml)]
 if(kind==='services'){
  const f=x.reported_facilities
  const fields=f?['Library','Play Ground','First Aid Room','Computer Lab'].map((k,i)=>t(k,['ലൈബ്രറി','കളിസ്ഥലം','പ്രഥമ ശുശ്രൂഷാ മുറി','കമ്പ്യൂട്ടർ ലാബ്'][i])+' '+(f[k]==='Yes'?t('yes','ഉണ്ട്'):t('no','ഇല്ല'))):[]
  return [t('Record checked ','പരിശോധിച്ചത് ')+x.checked,t(x.name,x.ml),[t(x.info,x.info_ml),x.email,...fields].filter(Boolean).join(' · ')]
 }
 if(kind==='accounts')return ['2024–25 · '+x.statement+' · '+x.schedule,x.name,money(x.amount_INR)]
 if(kind==='budget')return x.serial?[x.section+' · '+x.account_code,x.name,'2025–26 '+money(x.budget_2025_26_INR)+' → 2026–27 '+money(x.budget_2026_27_INR)]:['2026–27',t(x.name,x.ml),t('Receipts ','വരവ് ')+money(x.receipts_INR)+t(' · Expenditure ',' · ചെലവ് ')+money(x.expenditure_INR)+t(' · Estimated closing balance ',' · പ്രതീക്ഷിക്കുന്ന നീക്കിയിരിപ്പ് ')+money(x.closing_INR)]
 if(kind==='polling_stations')return [t('Ward ','വാർഡ് ')+x.ward+' · '+t(x.name,x.ml),x.station,t('Station code ','കേന്ദ്ര നമ്പർ ')+x.station_code]
 if(kind==='elections')return [x.year+' · '+t('Ward ','വാർഡ് ')+x.ward,t(x.name,x.ml||x.name),x.elected_member||t('Candidate votes ','സ്ഥാനാർഥികളുടെ ആകെ വോട്ട് ')+x.candidate_vote_sum+' · '+t('Margin ','ഭൂരിപക്ഷം ')+x.margin+' · '+t('Candidates ','സ്ഥാനാർഥികൾ ')+x.candidates]
 if(kind==='capabilities'||kind==='civic')return [kind==='capabilities'?t('Try asking','ചോദിക്കാം'):t('Public service','പൊതുസേവനം'),t(x.name,x.ml),t(x.info,x.info_ml)]
}
export const stationURL=sec.replace('/cnstncy/wd/','/ps/ps/')
export function capabilities(d){
 const url='https://anasvakyathodi.github.io/openkodur/'
 return [
  ['Panchayat and contacts','പഞ്ചായത്തും ബന്ധപ്പെടേണ്ട ഓഫീസുകളും',['civic'],'How do I contact the Assistant Engineer?','അസിസ്റ്റന്റ് എൻജിനീയറുടെ ഫോൺ നമ്പർ?',gp+'calls'],
  [d.wards.length+' wards, members and voter counts','വാർഡുകൾ, അംഗങ്ങൾ, വോട്ടർമാരുടെ എണ്ണം',['wards'],'Valiyad voters','വലിയാട് വോട്ടർമാർ',sec],
  [d.polling_stations.length+' polling stations and voter services','പോളിങ് സ്റ്റേഷനുകളും വോട്ടർ സേവനങ്ങളും',['polling_stations','civic'],'Ward 13 polling stations','വാർഡ് 13 പോളിങ് സ്റ്റേഷനുകൾ',stationURL],
  ['2025 elected members and 2020 vote summaries','2025 ലെ അംഗങ്ങളും 2020 ലെ വോട്ടുകളും',['elections'],'2020 Ward 10 election result','2020 വാർഡ് 10 തിരഞ്ഞെടുപ്പ് ഫലം',d.elections[0].source],
  ['Plans and spending for 2025–26 and 2026–27','പദ്ധതികളും ചെലവും',['projects','sulekha','project_context'],'2025-26 #145 details','2025-26 പദ്ധതി 145 വിവരങ്ങൾ',plan],
  ['Tender dates, estimates and related IDs','ടെൻഡർ തീയതികളും എസ്റ്റിമേറ്റും',['workrecords','project_mappings'],'Valiyad tender dates','വലിയാട് ടെൻഡർ തീയതികൾ',url+'data/project-mappings.json'],
  [d.followup.length+' zero-spending reviews','പൂജ്യം ചെലവുള്ള പദ്ധതികൾ',['followup'],'Valiyad why zero expenses?','വലിയാട് ചെലവ് പൂജ്യം എന്തുകൊണ്ട്?',url+'data/followup.csv'],
  ['Benefits, documents and deadlines','ആനുകൂല്യങ്ങളും രേഖകളും തീയതികളും',['benefits','programmes'],'Widow pension documents','വിധവാ പെൻഷൻ രേഖകൾ',d.benefits[0].source],
  ['Mapped places and distances','ഭൂപടത്തിലെ സ്ഥലങ്ങളും ദൂരവും',['places'],'Schools near Valiyad','വലിയാടിന് സമീപം സ്കൂൾ',url+'data/Places.geojson'],
  ['Issues, audits and proposed improvements','പ്രശ്നങ്ങളും ഓഡിറ്റും നിർദേശങ്ങളും',['evidence','priorities'],'Valiyad development priorities','വലിയാട് മുൻഗണനകൾ',url+'data/priorities.json'],
  ['New documents and source checks','പുതിയ രേഖകളും പരിശോധനകളും',['status'],'New documents','പുതിയ രേഖകൾ',url+'#updates'],
  ['Budget estimates','ബജറ്റ് കണക്കുകൾ',['budget'],'Property tax budget','വസ്തുനികുതി ബജറ്റ്',d.budget[0].source],
  ['Annual accounts','വാർഷിക കണക്കുകൾ',['accounts'],'Balance sheet','ബാലൻസ് ഷീറ്റ്',d.accounts.at(-1).source],
  ['Water works, schools and offices','ജലവിതരണം, സ്കൂളുകൾ, ഓഫീസുകൾ',['services'],'Valiyad school facilities','വലിയാട് സ്കൂൾ സൗകര്യങ്ങൾ',d.services.find(x=>x.id==='school-18458').source],
  ['Data quality and missing records','വിവരങ്ങളുടെ ലഭ്യത',['quality','ask'],'What data is missing?','ഏതൊക്കെ വിവരങ്ങൾ ലഭ്യമല്ല?',url+'data/status.json'],
  ['How to use OpenKodur','ഓപ്പൺകോഡൂർ ഉപയോഗിക്കാൻ',['capabilities','ask'],'What information can you give me?','എന്തൊക്കെ വിവരങ്ങൾ ലഭിക്കും?',url+'#data']
 ].map(([name,ml,tools,info,info_ml,source])=>({name,ml,tools,info,info_ml,source}))
}
export const limits=['Ask in English or Malayalam. Try a question below. I use public records, not personal voter data. I cannot file applications or certify work completion.','മലയാളത്തിലോ ഇംഗ്ലീഷിലോ ചോദിക്കാം. താഴെയുള്ള ചോദ്യങ്ങൾ പരീക്ഷിക്കുക. വ്യക്തിഗത വോട്ടർ വിവരങ്ങൾ ലഭ്യമല്ല. അപേക്ഷ സമർപ്പിക്കാനോ പണി പൂർത്തിയായെന്ന് സാക്ഷ്യപ്പെടുത്താനോ കഴിയില്ല.']
export function ask(D,input,lang='auto',evidenceId){
 let q=norm(input).replace(/\bu\b/g,'you'),ml=lang==='ml'||(lang==='auto'&&/[ഀ-ൿ]/.test(input)),t=(e,m)=>ml?m:e;
 const result=(title,note='',kind='',rows=[],source='')=>({title,note,kind,rows,source,language:ml?'ml':'en'});
 const locality=wardFor(D,input)
 const here=(...labels)=>!locality||mentionsWard(locality,labels.filter(Boolean).join(' '))
 const noMatches=(url=plan)=>({...result(t('No matching titles for ','പേരിൽ പൊരുത്തം കണ്ടെത്തിയില്ല · ')+(ml?locality.WardMal:locality.Ward_Name),t('This register may omit place names. Try a road name or project number.','എല്ലാ രേഖകളിലും സ്ഥലനാമം ഉണ്ടാകണമെന്നില്ല. റോഡിന്റെ പേരോ പദ്ധതി നമ്പറോ നൽകുക.'),'',[],/2026[-–/](?:20)?27/.test(q)?'https://plan.lsgkerala.gov.in/formulation/Public.aspx':url),unmatched:true})
 if(!evidenceId&&/(?:ward|വാർഡ്)\s*(?:no\.?|#)?\s*\d+\b/.test(q)&&!locality&&!/2020|2015/.test(q))return {...result(t('Which ward?','ഏത് വാർഡ്?'),t('Check the current ward name or number.','വാർഡ് പേരോ നമ്പറോ പരിശോധിക്കുക.'),'',[],sec),unmatched:true}
 const unavailable=()=>(!evidenceId&&lookup(D,q,t,result))||result(t('No verified answer for that question','സ്ഥിരീകരിച്ച മറുപടി ലഭ്യമല്ല'),t('Try a ward name, a project number or a topic such as drinking water.','വാർഡ് പേര്, പദ്ധതി നമ്പർ അല്ലെങ്കിൽ കുടിവെള്ളം പോലുള്ള വിഷയം ചോദിക്കുക.'));
 if(!evidenceId){
  if(/data quality|coverage gaps|what data is missing|missing records|ഏതൊക്കെ വിവരങ്ങൾ ലഭ്യമല്ല|ഡാറ്റ നിലവാരം/.test(q))
   return result(t('Data coverage','വിവരങ്ങളുടെ ലഭ്യത'),t('Gaps reflect our records only.','ഇവിടെയുള്ള രേഖകളിലെ കുറവുകൾ മാത്രം.'),'quality',quality(D),'https://anasvakyathodi.github.io/openkodur/data/status.json')
  const target=norm(input).match(/^(?:find record|രേഖ തിരയുക) (.+)$/)?.[1]
  if(target)return lookup(D,target,t,result)||result(t('No record with this title','ഈ പേരിൽ രേഖയില്ല'))
  if(/^(?:\d{5}|\d{11}|mlpjjm\d+(?:p\d+)?)$/.test(q)||publicIndex(D).get(lookupKey(input))?.every(e=>['services','civic','accounts'].includes(e.kind))){
   const found=lookup(D,input,t,result)
   if(found)return found
  }
 }
 if(/^(?:help|menu|hi|hello|options|capabilities|സഹായം|ഹലോ|നമസ്കാരം)[?.! ]*$|what (?:all )?(?:can|do|could) (?:you|openkodur|this (?:site|mcp|server|assistant)) (?:do|know|tell|offer|provide|help|answer|give|show)|what (?:all )?(?:info(?:rmation)?|data|topics|tools|questions|things|details|services|resources|records)(?: .*?)(?:you|available|ask|support|access|here|provide|mcp|can it give|can i get|can i find|do you have)|what can i ask|what (?:all )?(?:info|information|data|details) (?:is there|can be given|can it give)|what are your (?:tools|features)|how (?:can you help|to use openkodur)|your (?:capabilities|features)|എന്തൊക്കെ.*(?:വിവര|ചോദി|ചെയ്യ|സഹായ|അറിയ)|എങ്ങനെ സഹായിക്ക|എന്തെല്ലാം.*(?:വിവര|ചോദി|ചെയ്യ)|enthokke.*(?:ariyam|vivara|chodik|data|info)/.test(q)&&!evidenceId)
  return result(t('What you can ask OpenKodur','ഓപ്പൺകോഡൂറിനോട് ചോദിക്കാം'),t(...limits),'capabilities',capabilities(D),'https://anasvakyathodi.github.io/openkodur/#data')
 if(!evidenceId){
  const code=q.match(/\b(?:\d{7}|\d{9})\b/)?.[0]
  const topic=[[/property tax|വസ്തുനികുതി|കെട്ടിട നികുതി/,'property tax'],[/pension|പെൻഷ/,'pension'],[/housing|ഭവന/,'housing'],[/electricity|വൈദ്യുത/,'electricity'],[/tax|നികുതി/,'tax'],[/cash|പണം/,'cash'],[/grant|ഗ്രാന്റ്/,'grant']].find(([re])=>re.test(q))?.[1]
  if(/budget|ബജറ്റ്/.test(q)||code?.length===7){
   const rows=D.budget.filter(x=>code?x.account_code===code:topic?x.name.toLowerCase().includes(topic):!x.serial)
   if(!rows.length)return unavailable()
   return result(t('Kodur budget estimates','കോഡൂർ ബജറ്റ് കണക്കുകൾ'),t('Estimates only. Zero on one line cannot establish that a scheme stopped. The summary lists plan spending separately.','ബജറ്റ് തുകകൾ മാത്രം. പൂജ്യം എന്നത് പദ്ധതി നിർത്തിയതിന് തെളിവല്ല. പദ്ധതി ചെലവ് സംഗ്രഹത്തിൽ വേറെയുണ്ട്.'),'budget',rows,rows[0].source)
  }
  if(/annual accounts|balance sheet|income and expenditure|ബാലൻസ് ഷീറ്റ്|വാർഷിക കണക്ക/.test(q)||code?.length===9){
   const rows=D.accounts.filter(x=>code?x.account_code===code:(!topic||x.name.toLowerCase().includes(topic))&&(/balance sheet|ബാലൻസ്/.test(q)?x.schedule.startsWith('B'):!/income and expenditure/.test(q)||x.schedule.startsWith('I')))
   if(!rows.length)return unavailable()
   return result(t('Accounts · 2024–25','വാർഷിക കണക്കുകൾ · 2024–25'),t('Keep income, expenses and balances separate. Cash may be restricted.','വരവും ചെലവും ആസ്തിയും പ്രത്യേകം കാണുക. തുക വിനിയോഗിക്കുന്നതിന് നിയന്ത്രണങ്ങൾ ഉണ്ടാകാം.'),'accounts',rows,rows[0].source)
  }
  const service=[[/akshaya|അക്ഷയ/,'akshaya'],[/veterinary|മൃഗാശുപത്രി/,'vet'],[/village office|വില്ലേജ് ഓഫീ/,'village'],[/\b(?:phc|fhc)\b|health cent|ആരോഗ്യ കേന്ദ്ര|ആരോഗ്യകേന്ദ്ര/,'health'],[/jal jeevan|jjm|ജലജീവ|kwa progress/,'MLP'],[/school|സ്കൂൾ|വിദ്യാലയ/,'school']].find(([re])=>re.test(q))?.[1]
  if(service&&!/near|സമീപ|അടുത്ത|polling|booth|പോളി|project|പദ്ധതി|complaint|പരാതി/.test(q)){
   const rows=D.services.filter(x=>x.id.startsWith(service)&&here(x.name,x.ml,x.info,x.info_ml))
   if(locality&&!rows.length)return noMatches('https://anasvakyathodi.github.io/openkodur/data/services.json')
   return result(t('Kodur public services','കോഡൂർ പൊതുസേവനങ്ങൾ'),t('Selected public records. Verify current availability locally.','തിരഞ്ഞെടുത്ത രേഖകൾ. നിലവിലെ സ്ഥിതി നേരിട്ട് ഉറപ്പാക്കുക.'),'services',rows,rows[0]?.source)
  }
  const office=[
   ['engineer',/assistant engineer|engineer.*(?:phone|contact|number)|അസിസ്റ്റന്റ് എൻജിനീയ|എഞ്ചിനീയർ/],
   ['agriculture',/agricultur(?:e|al) office|krishi bhavan|കൃഷി ഓഫീ|കൃഷിഭവ/],
   ['office',/panchayat.*(?:contact|phone|email|address|number)|office (?:number|contact|phone)|പഞ്ചായത്ത.*(?:ഫോൺ|നമ്പർ|വിലാസം)/],
   ['profile',/about kodur|panchayat (?:profile|area)|which taluk|വിസ്തീർ|താലൂക്ക്|കോഡൂരിനെക്കുറിച്ച്/],
   ['land',/terrain|geography|main crops|ഭൂപ്രകൃതി/],
   ['voter-status',/voter.*application status|വോട്ടർ അപേക്ഷയുടെ സ്ഥിതി/],
   ['voter-apply',/voter.*(?:register|add name|correction|transfer|enrol)|(?:register|apply).*vot|വോട്ടർ.*(?:ചേർക്ക|തിരുത്ത|മാറ്റം)/],
   ['voter-search',/voter (?:search|id|lookup)|(?:find|check|search).*voter|വോട്ടർ.*പേര്/],
   ['voter-roll',/voters? list|electoral roll|വോട്ടർ പട്ടിക/],
   ['birth',/birth certificate|ജനന സർട്ടിഫിക്കറ്റ്/],['death',/death certificate|മരണ സർട്ടിഫിക്കറ്റ്/],
   ['marriage',/marriage certificate|വിവാഹ സർട്ടിഫിക്കറ്റ്/],['property',/property tax|building permit|വസ്തുനികുതി|നിർമാണ അനുമതി/]
  ].find(([,re])=>re.test(q))
  if(office||/voter services|വോട്ടർ സേവന|^contacts?$/.test(q)){
   const a=D.civic.filter(x=>office?x.id===office[0]:/voter|വോട്ട/.test(q)?x.id.startsWith('voter-'):x.phone)
   return result(t('Kodur public services','കോഡൂർ പൊതുസേവനങ്ങൾ'),'','civic',a,a[0]?.source)
  }
 }
 if(!q)return unavailable();
 if(/(?:file|submit|lodge|raise|register|track|how|where).*complaint|complaint (portal|website)|grievance portal|k.?smart|പരാതി (നൽക|സമർപ്പി|രജിസ്റ്റർ|എങ്ങനെ|എവിടെ)|പരാതിപ്പെട/.test(q)){
  return result(t('File a complaint with Kodur GP','കോഡൂർ പഞ്ചായത്തിൽ പരാതി നൽകുക'),t('Sign in as a citizen. Select Apply → PGR & Complaints → Complaints & Grievances. Choose Malappuram and Kodur Grama Panchayat. Keep the reference and check My Applications.','സിറ്റിസൺ ലോഗിൻ വഴി Apply → PGR & Complaints → Complaints & Grievances തുറക്കുക. മലപ്പുറം, കോഡൂർ ഗ്രാമപഞ്ചായത്ത് തിരഞ്ഞെടുക്കുക. നമ്പർ സൂക്ഷിക്കുക. My Applications വഴി നില പരിശോധിക്കാം.'),'programmes',[
   ['Kerala','K-SMART','കെ-സ്മാർട്ട്','File and track a grievance','പരാതി നൽകാനും നില അറിയാനും','https://ksmart.lsgkerala.gov.in/'],
   ['Kerala','Malayalam guide','മലയാളം മാർഗരേഖ','Official instructions','ഔദ്യോഗിക നിർദേശങ്ങൾ','https://cdn.ksmart.lsgkerala.gov.in/common/webpage/news/KSmart_PGR_User_Manual.pdf#page=3'],
   ['Kodur','Office feedback','ഓഫീസ് സേവന അഭിപ്രായം','Rate office services separately','ഓഫീസ് സേവനത്തെ വിലയിരുത്താം',gp+'feedback']
  ])
 }
 if(evidenceId){
  const x=D.evidence.find(r=>r.id===evidenceId)
  if(!x)return unavailable()
  const rows=(x.projects_2025_26||[]).map(n=>D.projects.find(p=>p.project===n)).filter(Boolean)
  const next=t(x.follow_up,x.follow_up_ml)
  const fact=t(x.finding,x.ml)
  const check=/next|verify|who.*ask|follow|check|record.*request|നടപടി|പരിശോധി|ചോദിക്ക|എന്ത് ചെയ്യ/.test(q)
  let note=check?next:fact
  if(x.id==='shared-roads'&&rows.length===3){
   const spent=rows.reduce((s,r)=>s+r.spent_INR,0),budget=rows.reduce((s,r)=>s+r.outlay_INR,0)
   note=t('Reported ','ചെലവ് ')+money(spent)+t(' of ',' / ')+money(budget)+t('. Difference ','. വ്യത്യാസം ')+money(budget-spent)+t('. This does not establish what is still payable.',' ഇത് നൽകാനുള്ള തുകയാണെന്ന് ഉറപ്പില്ല.')+(check?' '+next:'')
  }
  if(/why|completed|finished|delay|കാരണം|പൂർത്തി/.test(q))note+=' '+t('This record alone cannot verify the cause or present status.','ഈ രേഖയിൽ നിന്ന് മാത്രം കാരണമോ ഇപ്പോഴത്തെ സ്ഥിതിയോ ഉറപ്പിക്കാനാകില്ല.')
  const r=result(x.area+' · '+x.date,note,rows.length?'projects':'evidence',rows.length?rows:[x],x.source)
  return {...r,record:x}
 }
 if(/new doc|latest doc|new report|പുതിയ രേഖ|പുതിയ റിപ്പോർട്ട്/.test(q)){
  const a=D.status.history||[]
  return result(t('Document history','രേഖകളുടെ പട്ടിക'),t('Initial links are listed separately from discoveries. Dates indicate first observation.','ആദ്യം കണ്ടെത്തിയ തീയതിയാണ് കാണിക്കുന്നത്.'),'programmes',a.map(x=>['',x.name,x.name,(x.baseline?'Initial list · ':'New link · ')+x.first,(x.baseline?'ആദ്യ പട്ടിക · ':'പുതിയ ലിങ്ക് · ')+x.first,x.url]))
 }
 if(/data update|data fresh|last update|when.*updated|real data|scrap|source status|അവസാനം പരിശോധി|ഡാറ്റ പുതു/.test(q)){
  const checks=Object.entries(D.status.checks)
  return result(t('Official source checks','ഔദ്യോഗിക ഉറവിടങ്ങൾ'),t('Daily checks scheduled at 6:47 am IST. Figures and notices refresh after validation. Benefits, translations and project links require review.','ദിവസവും രാവിലെ 6:47 ന് പരിശോധന നിശ്ചയിച്ചിട്ടുണ്ട്. തുകയും അറിയിപ്പുകളും പരിശോധിച്ച് പുതുക്കും. ആനുകൂല്യങ്ങൾ, പരിഭാഷ, പദ്ധതി ബന്ധങ്ങൾ എന്നിവയ്ക്ക് പ്രത്യേക പരിശോധന വേണം.'),'programmes',checks.map(([k,v])=>['',k,k,(v.error?'Check failed. Previous data retained. ':'')+'Last successful check '+(v.checked||'—'),(v.error?'പരിശോധന പരാജയപ്പെട്ടു. ':'')+'അവസാന വിജയകരമായ പരിശോധന '+(v.checked||'—'),v.url]))
 }
 if(/priorit|missing projects|development needs|what.*improve|what.*needed|മുൻഗണന|ആവശ്യമായ പദ്ധത|വികസന ആവശ്യം/.test(q)){
  const a=D.priorities.filter(x=>locality?here(x.scope):/panchayat|പഞ്ചായത്ത/.test(q)?x.scope==='Kodur':true)
  return result(t('Development priorities','വികസന മുൻഗണനകൾ'),t('Independent proposals, 1 Jan 2027. Verify local gaps with residents. Numbers refer to related 2026–27 projects.','സ്വതന്ത്ര നിർദേശങ്ങൾ. ആവശ്യങ്ങൾ നേരിട്ട് പരിശോധിക്കുക. നമ്പറുകൾ ബന്ധപ്പെട്ട 2026–27 പദ്ധതികളുടേതാണ്.'),'priorities',a,'https://anasvakyathodi.github.io/openkodur/#priorities')
 }
 const portal='https://plan.lsgkerala.gov.in/formulation/Public.aspx'
 const year=/2026[-–/](?:20)?27|\/26[-–]27/.test(q)?'2026-2027':/2025[-–/](?:20)?26|\/25[-–]26/.test(q)?'2025-2026':''
 const plain=q.replace(/80 (?:projects|പദ്ധതി)/g,'').replace(/20\d\d[-–/]\d{2,4}|\/(?:25[-–]26|26[-–]27)|(?:ward|വാർഡ്)\s*\d+/g,'')
 const explicit=plain.match(/(?:#|project\s*(?:no\.?|number)?|പദ്ധതി|പ്രോജക്ട്)\s*(\d{1,3})(?!\d)/)
 const number=explicit||plain.match(/(?:^|[^0-9])(\d{1,3})(?![0-9])/)
 const id=q.match(/(?:g\d{6}|20\d\d_lsgd_\d+_\d+|boq_\d+)/)?.[0]
 const workIntent=/issue[ds]? date|bid opening|opening date|work ?order|tender|boq|bill of quantities|estimate|complet(?:ion|ed)|award date|ടെൻഡർ|ടെണ്ടർ|കരാർ|പ്രവൃത്തി ഉത്തരവ്|എസ്റ്റിമേറ്റ്|പൂർത്തിയാ|പൂർത്തീകരണ/.test(q)
 const detail=explicit&&(/what happened|status|context|dates?|തീയതി|details|നില|വിവരം|വിശദാംശ|എന്തായി/.test(q)||year||!D.projects.some(p=>p.project===+explicit[1]))
 if((workIntent||id||detail||year&&number&&/\d\/(?:25|26)[-–]/.test(q))&&D.workrecords){
  const ward=q.match(/(?:ward|വാർഡ്)\s*(\d+)/)
  if(ward&&!explicit&&!id&&!locality)return result(t('Search by place or project','സ്ഥലമോ പദ്ധതി നമ്പറോ നൽകുക'),t('Tender records do not establish complete ward allocations.','ടെൻഡർ രേഖകൾ മുഴുവൻ വാർഡ് വിഹിതവും വ്യക്തമാക്കുന്നില്ല.'))
  const a=D.workrecords.filter(x=>(!year||x.year===year)&&(id?[x.tender_id,x.boq?.split('.')[0],...x.notices.map(n=>n.window)].some(s=>s?.toLowerCase()===id):number?x.project===+number[1]:x.notices.length)&&here(x.title,x.title_ml))
  if(!a.length)return locality?noMatches('https://anasvakyathodi.github.io/openkodur/data/workrecords.json'):unavailable()
  if(number&&!id&&!year&&a.length>1)return result(t('Choose the financial year','സാമ്പത്തിക വർഷം തിരഞ്ഞെടുക്കുക'),t('This project number occurs in both years. Check the titles before comparing.','രണ്ടു വർഷത്തിലും ഈ നമ്പറുണ്ട്. പേരുകൾ പരിശോധിക്കുക.'),'workrecords',a)
  return result(t('Work records','പ്രവൃത്തി രേഖകൾ')+' · '+a.length,t('Reviewed 1 Jan 2027. No signed order, sanctioned itemised estimate or actual completion date verified. Tender periods and reported awards do not prove completion. Location matches use titles only, not ward allocations.','പരിശോധന 1 ജനുവരി 2027. ഒപ്പിട്ട ഉത്തരവ്, വിശദമായ അംഗീകൃത എസ്റ്റിമേറ്റ്, പൂർത്തിയായ തീയതി എന്നിവ സ്ഥിരീകരിച്ചിട്ടില്ല. ടെൻഡർ കാലാവധിയും കരാർ വിവരവും പൂർത്തീകരണത്തിന് തെളിവല്ല. പേരിലെ പൊരുത്തം മാത്രം. വാർഡ് വിഹിതമല്ല.'),'workrecords',a,a[0].notices[0]?.source||a[0].source)
 }
 const track=/carry|carried|follow.?up|spill.?over.*2026|തുടർപദ്ധതി|തുടർ പദ്ധതി|സ്പിൽ.*2026/.test(q)
 if(track||(/why|എന്തുകൊണ്ട്|കാരണം/.test(q)&&/zero|പൂജ്യ|ചെലവ|spen|expense|₹0/.test(q))){
  const a=D.followup.filter(x=>(!number||x.project===+number[1])&&here(x.short_label,x.title))
  if(!a.length)return unavailable()
  return result(t('Zero spending · '+a.length+' reviewed','ചെലവ് പൂജ്യം · '+a.length+' പരിശോധനകൾ'),t('2025–26 → 2026–27. Matching names alone cannot confirm carryover. No official reason verified. Ask for the revised ID, work order and bill dates.','പേര് മാത്രം കൊണ്ട് തുടർച്ച ഉറപ്പിക്കാനാവില്ല. ഔദ്യോഗിക കാരണം ലഭിച്ചിട്ടില്ല. പുതിയ നമ്പറും പ്രവൃത്തി ഉത്തരവും ബിൽ തീയതികളും ചോദിക്കുക.'),'followup',a,portal)
 }
 if(/2026[-–/](?:20)?27/.test(q)&&!/(budget|ബജറ്റ്|audit)/.test(q)){
  let a=D.sulekha.filter(x=>x.year==='2026-2027'&&(!number||x.project===+number[1])&&here(x.title)&&(!/zero|പൂജ്യ/.test(q)||!x.spent_INR)&&(!/road|റോഡ/.test(q)||x.title.includes('റോഡ')))
  if(!a.length)return locality?noMatches():unavailable()
  return result('2026–27 · '+a.length+t(' approved projects',' അംഗീകൃത പദ്ധതികൾ'),t('Sulekha · Malayalam titles. Place names are title matches, not ward allocations.','സുലേഖ · പേരിലെ പൊരുത്തം മാത്രം. വാർഡ് വിഹിതമല്ല.'),'sulekha',a,portal)
 }
 if(/vaya+s|vayass|vayasa|vayodha|vayoja|muthirn|muthass|elderly|older (?:adults|people|residents)|old people|senior|വയോജന|പ്രായമായ|വയസ്സായ|മുതിർന്ന/.test(q)&&!/pension|പെൻഷ/.test(q)){
  const rows=D.benefits.filter(x=>/old age|mandahasam/i.test(x.name))
  for(const x of D.sulekha.filter(x=>x.year==='2026-2027'&&[133,149].includes(x.project)&&x.title.includes('വയോജന'))){
   const prefix='2026–27 #'+x.project+' · '
   rows.push({name:prefix+(x.project===133?'Medical camp and assistive devices':'Senior day home'),ml:prefix+x.title,office:'Kodur GP',source:portal,checked:D.status.checks['Sulekha 2026–27'].checked.slice(0,10),who:'Approved project for older residents. Confirm availability with Kodur GP.',who_ml:'വയോജനങ്ങൾക്കുള്ള അംഗീകൃത പദ്ധതി. ലഭ്യത പഞ്ചായത്തിൽ ഉറപ്പാക്കുക.',deadline:'Intake and deadline unverified.',deadline_ml:'അപേക്ഷാ തീയതി സ്ഥിരീകരിച്ചിട്ടില്ല.',docs:'Ask Kodur GP for the current checklist.',docs_ml:'രേഖകളുടെ പട്ടിക പഞ്ചായത്തിൽ ചോദിക്കുക.'})
  }
  return result(t('Options for older residents','വയോജനങ്ങൾക്ക് ലഭ്യമായ സഹായങ്ങൾ'),t('Check eligibility and current openings with Kodur GP on 0483 2868756.','അർഹതയും ലഭ്യതയും അറിയാൻ 0483 2868756 ൽ വിളിക്കുക.'),'benefits',rows)
 }
 if(/(?:20[0-9]{2})[-–/](?:[0-9]{2,4})/.test(q)&&!/(?:2025[-–/](?:20)?26|2026[-–/](?:20)?27|2024[-–/]25|2023[-–/]24)/.test(q))return unavailable();
 if(/^(?:എന്റെ|my) (?:ward|വാർഡ്)/.test(q)&&!/[0-9]/.test(q))return result(t('Which ward?','ഏത് വാർഡ്?'),t('Enter a ward name.','വാർഡിന്റെ പേര് നൽകുക.'));
 if(/(?:district|ജില്ലാ).*(?:notice|അറിയിപ്പ്|jobs|ഒഴിവ്)/.test(q)){
 const {listings:items}=opportunities(D.status)
 return result(t('Dated district notices','ജില്ലാ അറിയിപ്പുകൾ'),t('Check the district portal for changes.','ജില്ലാ വെബ്സൈറ്റിൽ ഉറപ്പാക്കുക.'),'programmes',items.length?items.map(x=>['Malappuram',x.name,x.name,x.status,x.status,x.url]):D.programmes.slice(3,5))
 }
 if(/(?:what|which|tell|list).*benefit|ആനുകൂല്യ/.test(q)&&!/(?:pension|പെൻഷ|വിധവ|വിധവാ)/.test(q))return result(t('Benefit guides','ആനുകൂല്യങ്ങൾ'),t('Verify current intake with each office.','ഓഫീസിൽ അപേക്ഷാ തീയതി ഉറപ്പാക്കുക.'),'benefits',D.benefits)
 
 if(/president|പ്രസിഡ/.test(q)){
 const x=D.wards.find(x=>/vice|വൈസ്/.test(q)?x.member_role.includes('Vice President'):x.member_role.endsWith(' President'))
 return result(x.member_role,t('Kodur Grama Panchayat','കോഡൂർ ഗ്രാമപഞ്ചായത്ത്'),'wards',[x],gp+'members-list')
 }
 if(/how many wards|list wards|all wards|എത്ര വാർഡ|എല്ലാ വാർഡ/.test(q)&&!/project|spend|പദ്ധതി/.test(q))return result(D.wards.length+t(' wards',' വാർഡുകൾ'),t('Current electoral wards','നിലവിലെ വാർഡുകൾ'),'wards',D.wards,sec);
 if(/state plans|district plans|state schemes|district schemes|സംസ്ഥാന പദ്ധതി|ജില്ലാ പദ്ധതി|malappuram schemes|life mission|ലൈഫ് മിഷൻ|kasp/i.test(q))return result(t('Wider programmes','സംസ്ഥാന, ജില്ലാ പദ്ധതികൾ'),t('Local eligibility requires confirmation.','പ്രാദേശിക ലഭ്യത ഉറപ്പാക്കുക.'),'programmes',D.programmes); const b=D.benefits.filter(x=>x.keywords.split(' ').some(k=>k!=='pension'&&q.includes(k)));
 if(/benefit|pension|eligib|deadline|documents|schemes|apply|അപേക്ഷ|രേഖകൾ|പെൻഷ|പെന്‍ഷ|സഹായം|ആനുകൂല്യ|അവസാന തീയതി|വേതനം|penshan|pension|unemployment|widow|വിധവ/.test(q)){
  let a=b.length?b:/pension|പെൻഷ|പെന്‍ഷ/.test(q)?D.benefits.slice(0,5):D.benefits;
  if(/വിവാഹസഹായ|marriage|wedding|കല്യാണ/.test(q))a=D.benefits.slice(-1);
  return result(t('Benefit guide','ആനുകൂല്യങ്ങൾ'),t('Check eligibility and intake with Kodur before applying. Never send documents here.','അപേക്ഷിക്കുന്നതിന് മുമ്പ് പഞ്ചായത്തിൽ ഉറപ്പാക്കുക. ഇവിടെ രേഖകൾ അയക്കരുത്.'),'benefits',a)
 }
 const old=/2020|2015|former|old ward|മുൻ വാർഡ്|പഴയ/.test(q);
 const wn=q.replace(/20\d\d[-–/](?:20)?\d\d/g,'').replace(/\b20\d{2}\b/g,'').match(/(?:ward|വാർഡ(?:്|ു)?|വാർഡ്)\s*(?:no\.?|number|നമ്പർ|#)?\s*(\d{1,2})\b|(\d{1,2})\s*(?:ാം|th|nd|st|rd)?\s*(?:ward|വാർഡ്)/);
 const no=Number(wn?.[1]||wn?.[2]);
 let w=D.wards.find(x=>mentionsWard(x,input));
 if(!w&&/valiyad|വലിയാ[ടട്ട]|വലിയാ[ട]്/.test(q))w=D.wards[12];
 if(!w&&/ചേളൂ|ചെളൂ/.test(q))w=D.wards[11];
 if(!w&&/east kodoor|ഈസ്റ്റ് കോഡൂ/.test(q))w=D.wards[9];
 if(/turnout|polling percentage|പോളിങ് ശതമാനം/.test(q))return result(t('Turnout unavailable','പോളിങ് ശതമാനം ലഭ്യമല്ല'),t('Registered voters and candidate vote sums cannot be used to calculate turnout across different years.','വ്യത്യസ്ത വർഷങ്ങളിലെ കണക്കുകൾ ചേർത്ത് പോളിങ് ശതമാനം കണക്കാക്കാനാവില്ല.'),'',[],sec)
 if(/election result|elected members? (?:in |for )?202[05]|who won|winning margin|votes polled|തിരഞ്ഞെടുപ്പ് ഫലം|തെരഞ്ഞെടുപ്പ് ഫലം|ആര് ജയിച്ചു|ഭൂരിപക്ഷം|(?:2020|2025).*(?:votes|election|വോട്ട്|തിരഞ്ഞെടുപ്പ്)/.test(q)){
  const year=/2020/.test(q)?2020:2025
  if(/\b(?:19|20)\d{2}\b/.test(q)&&!/2020|2025/.test(q))return unavailable()
  const rows=D.elections.filter(x=>x.year===year&&(!no||x.ward===no)&&(!w||norm(x.name)===norm(w.Ward_Name)||year===2025&&x.ward===w.WardNumber))
  if(!rows.length)return unavailable()
  return result(year+t(' · Kodur election',' · കോഡൂർ തിരഞ്ഞെടുപ്പ്'),year===2020?t('Historical wards. Sum of candidate votes, not registered electors or turnout.','പഴയ വാർഡുകൾ. സ്ഥാനാർഥികൾക്ക് ലഭിച്ച വോട്ടുകളുടെ ആകെ എണ്ണം. വോട്ടർ പട്ടികയിലെ എണ്ണമോ പോളിങ് ശതമാനമോ അല്ല.'):t('Elected members only. Vote totals and turnout are unavailable here.','തിരഞ്ഞെടുക്കപ്പെട്ട അംഗങ്ങൾ മാത്രം. വോട്ടുകളുടെ എണ്ണവും പോളിങ് ശതമാനവും ലഭ്യമല്ല.'),'elections',rows,rows[0].source)
 }
 if(old&&/electors?|voters?|വോട്ടർ/.test(q))return result(t('Historical roll counts unavailable','പഴയ വോട്ടർ കണക്ക് ലഭ്യമല്ല'),t('The 2020 file gives candidate votes only.','2020 രേഖയിൽ സ്ഥാനാർഥികൾക്ക് ലഭിച്ച വോട്ടുകൾ മാത്രം.'),'',[],D.elections.find(x=>x.year===2020).source)
 if(no===10&&!w&&!old&&/^(?:ward|വാർഡ്)\s*10[ ?.]*$/.test(q)&&!/current|now|ഇപ്പോ|നിലവ/.test(q))return result(t('Which Ward 10?','ഏത് പത്താം വാർഡ്?'),t('Today it is East Kodur. In 2020 it was Valiyad, now Ward 13. Choose a name.','ഇപ്പോൾ ഈസ്റ്റ് കോഡൂർ. 2020ൽ വലിയാട് ആയിരുന്നു. വലിയാട് ഇപ്പോൾ വാർഡ് 13. പേര് തിരഞ്ഞെടുക്കുക.'),'choose',[D.wards[9],D.wards[12]],sec);
 if(no&&!w)w=old?(no===10?D.wards[12]:no===8?D.wards[9]:null):D.wards[no-1];
 if(wn&&!w)return unavailable();
 if(w&&no&&no!==w.WardNumber&&!(no===10&&w.WardNumber===13)&&!(no===8&&w.WardNumber===10))return unavailable();
 if(!w&&!/my ward|എന്റെ വാർഡ/.test(q)&&/ward|വാർഡ/.test(q)&&!wn&&!/all wards|എല്ലാ വാർഡ/.test(q))return unavailable();
 if(/polling (?:place|station|booth|centre|center)|booths?|where (?:can|do|should) i vote|പോളി[ങം]|ബൂത്ത്|വോട്ട് ചെയ്യേണ്ട/.test(q)){
  if(old)return unavailable()
  const rows=D.polling_stations.filter(x=>!w||x.ward===w.WardNumber)
  return result(rows.length+t(' polling stations',' പോളിങ് സ്റ്റേഷനുകൾ'),t('Ward directory only. Confirm your own station with the Election Commission.','വാർഡിലെ കേന്ദ്രങ്ങൾ മാത്രം. സ്വന്തം പോളിങ് സ്റ്റേഷൻ തിരഞ്ഞെടുപ്പ് കമ്മീഷനിൽ ഉറപ്പാക്കുക.'),'polling_stations',rows,stationURL)
 }
 const loc=w?(ml?w.WardMal:w.Ward_Name):'';
 const hint=w?.WardNumber===13?t('Valiyad is Ward 13 today and was Ward 10 in 2020. ','വലിയാട് ഇപ്പോൾ വാർഡ് 13, 2020ൽ വാർഡ് 10. '):'';
 const topic=topics.find(x=>new RegExp(x[1]).test(q)), rx=topic?new RegExp(topic[2],'i'):null;
 const zero=/zero|no (?:booked )?(?:spend|expend)|unspent|not spent|പൂജ്യ|ചെലവില്ല|ചെലവാകാത്ത|ചെലവഴിക്കാത്ത|ചെലവഴിച്ചിട്ടില്ല|ചെലവ് (?:രേഖപ്പെടുത്താത്ത|ഇല്ല|പൂജ്യം|വരാത്ത|ചെയ്യാത്ത|0)|chelavil|chelavilla/.test(q);
 const num=q.match(/(?:project|പദ്ധതി|പ്രോജക്റ്റ്|പ്രോജക്ട്)\s*(?:no\.?|number|നമ്പർ|#)?\s*(\d{1,3})(?!\d)|^#?(\d{1,3})$/);
 const ev=/complaint|issue|news|audit|പരാതി|ഓഡിറ്റ്|വാർത്ത|പ്രശ്ന|evidence|tender|ടെൻഡ|jjm|ജലജീവ|flood|പ്രളയ|വെള്ളപ്പൊക്ക|ക്ഷാമ/.test(q);
 const spending=projectWords.test(q)||/project|പദ്ധതി|പദ്ധതിക|ചെലവ|ഫണ്ട്|പണം|പണി|വികസന|spen|fund|allocat|budget|ബജറ്റ്|works|plan|chelav|padhathi/.test(q);
 if(/population|ജനസംഖ്യ/.test(q))return w?result(t('Current ward population unavailable','നിലവിലെ വാർഡ് ജനസംഖ്യ ലഭ്യമല്ല'),t('Voters do not represent all residents.','വോട്ടർമാരുടെ എണ്ണം ജനസംഖ്യയ്ക്ക് തുല്യമല്ല.')):result(t('45,472 residents in 2011','2011ൽ 45,472 പേർ'),t('Kodur panchayat · historical population','കോഡൂർ പഞ്ചായത്ത് · പഴയ ജനസംഖ്യ'),'',[],gp);
 if(/my ward|എന്റെ വാർഡ/.test(q)&&!w)return result(t('Which ward?','ഏത് വാർഡ്?'),t('Enter a ward name.','വാർഡിന്റെ പേര് നൽകുക.'));
 if(/2026[-–/]27|2026[-–/]2027|2024[-–/]25|2023[-–/]24/.test(q)&&!ev){
 let year=q.slice(q.search(/202[346]/),q.search(/202[346]/)+4);
 const a=D.evidence.filter(x=>x.date.startsWith(year)&&(!w||x.area.toUpperCase().includes(w.Ward_Name))&&(!rx||rx.test(x.finding)));
 return result(t('Full project ledger unavailable for '+year,t('','ഈ വർഷത്തെ പൂർണ പദ്ധതി പട്ടിക ലഭ്യമല്ല')),t('Related dated records only.','ബന്ധപ്പെട്ട രേഖകൾ മാത്രം.'),'evidence',a);
 }
 if(w&&!num&&!ev&&!zero&&(!topic&&!spending||/member|മെമ്പർ|അംഗം|പ്രതിനിധി|വോട്ട|elector|voter|വാർഡ് നമ്പർ|ward number/.test(q)))return result(loc+' · '+t('Ward ','വാർഡ് ')+w.WardNumber,hint+((/member|മെമ്പ|അംഗം|പ്രതിനിധി/.test(q))?w.member_role:fmt(w.electors)+t(' registered electors.',' വോട്ടർമാർ.')),'wards',[w],sec);
 if(/വോട്ട|elector|voter/.test(q)&&!w){
  const sum=k=>fmt(D.wards.reduce((s,x)=>s+x[k],0))
  return result(sum('electors')+t(' registered electors',' വോട്ടർമാർ'),t('Men ','പുരുഷൻ ')+sum('roll_m')+t(' · Women ',' · സ്ത്രീ ')+sum('roll_f')+t(' · Other ',' · മറ്റുള്ളവർ ')+sum('roll_other')+t('. Current register, not population or turnout.','. വോട്ടർ പട്ടികയിലെ എണ്ണം മാത്രം.'),'wards',D.wards,sec)
 }
 if(/near|place|അടുത്ത|സമീപ|bus stop|ബസ്|എവിടെ|where is|location/.test(q)&&!num&&!ev){
 const near=w?.WardNumber===13&&/near|അടുത്ത|സമീപ/.test(q)
 const a=D.places.filter(x=>(near?x.pin_m<=1000:!w||x.ward===w.WardNumber)&&(!rx||rx.test(x.kind+' '+x.name))).sort((a,b)=>a.pin_m-b.pin_m);
 return result(a.length+t(' mapped places',' സ്ഥലങ്ങൾ'),(near?t('Within 1 km, including nearby wards. ','ഒരു കിലോമീറ്ററിനുള്ളിൽ, സമീപ വാർഡുകൾ ഉൾപ്പെടെ. '):'')+t('Straight-line metres from the Valiyad pin. Coverage is incomplete.','വലിയാട് പിൻ മുതൽ നേർരേഖാ ദൂരം. പട്ടിക അപൂർണം.'),'places',a,'https://www.openstreetmap.org/copyright')}
 let match=x=>!w||mentionsWard(w,x);
 if(ev){let a=D.evidence.filter(x=>match(x.area)&&(!rx||rx.test(x.finding+' '+x.ml)));return result(a.length+t(' dated records',' രേഖകൾ'),t('Check dates and current status. These are selected reports.','തീയതിയും ഇപ്പോഴത്തെ സ്ഥിതിയും പരിശോധിക്കുക. തിരഞ്ഞെടുത്ത റിപ്പോർട്ടുകൾ മാത്രം.'),'evidence',a)}
 if(!topic&&!spending&&!zero&&!num&&!w)return unavailable();
 if(/budget|ബജറ്റ്/.test(q)&&!w&&!num&&!/2025/.test(q))return result(t('2026–27 budget','2026–27 ബജറ്റ്'),t('Estimates only.','പ്രതീക്ഷിത തുക മാത്രം.'),'evidence',D.evidence.filter(x=>x.date==='2026–27'));
 if(!w&&!num&&!zero&&spending&&!topic&&!/kodur|കോഡൂ|panchayat|മൊത്ത|എത്ര|total|all projects|^projects?$|plan expenditure|2025|എല്ലാ/.test(q))return unavailable();
 if(/contractor|corrupt|അഴിമതി|കരാറുകാര|completed|പൂർത്തിയായ|\bpending|stolen/.test(q))return unavailable();
 let a=D.projects.filter(p=>num?p.project===Number(num[1]||num[2]):match(p.short_label)&&(!rx||rx.test(p.short_label))&&(!zero||!p.spent_INR));
 if(!a.length&&locality&&zero&&!num&&D.projects.some(p=>match(p.short_label)&&(!rx||rx.test(p.short_label))))return {...result(t('No matching zero-spending entries','പൊരുത്തപ്പെട്ട പദ്ധതികളിൽ പൂജ്യം ചെലവുള്ളവ ഇല്ല'),t('2025–26 · Place-name matches only.','2025–26 · പേരിലെ പൊരുത്തം മാത്രം.'),'projects',[],plan),unmatched:true}
 if(!a.length)return locality&&!num?noMatches():unavailable();
 let spent=a.reduce((s,p)=>s+p.spent_INR,0),planned=a.reduce((s,p)=>s+p.outlay_INR,0);
 const title=num?'#'+a[0].project+' · '+money(spent)+t(' spent',' ചെലവ്'):a.length+t(zero?' projects with zero booked expenditure':' matching projects',zero?' പദ്ധതികളിൽ ചെലവ് പൂജ്യം':' പദ്ധതികൾ');
 let note='2025–26 · '+hint+(w&&!num?t('Place-name matches only. The report gives no ward total. ','പേരുള്ള പദ്ധതികൾ മാത്രം. വാർഡിന്റെ മൊത്തം തുക റിപ്പോർട്ടിലില്ല. '):t('Planned ','അടങ്കൽ ')+money(planned)+t(' · spent ',' · ചെലവ് ')+money(spent)+'. ')+(zero||!spent?t('A zero entry does not prove work never started.','പൂജ്യം ചെലവ് എന്നത് പണി തുടങ്ങിയില്ല എന്നതിന് തെളിവല്ല.'):'');
 return result(title,note,'projects',a,num?a[0].source:plan+'#page=24')
}
const fmt=n=>n.toLocaleString('en-IN');

// Rebuild from public labels only. No query logs, model output or resident details.
const indexesBySnapshot=new WeakMap()
const lookupKey=s=>norm(s).replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()
export function publicIndex(d){
 if(indexesBySnapshot.has(d))return indexesBySnapshot.get(d)
 const index=new Map()
 for(const kind of ['services','civic','benefits','budget','accounts','workrecords','sulekha']){
  for(const x of d[kind]||[]){
   if(!x.source?.startsWith('https://'))continue
   const labels=[x.name,x.ml,x.title,x.title_ml,x.school_code,x.udise,x.account_code]
   if(kind==='services'&&x.id.startsWith('MLP'))labels.push(x.id)
   for(const raw of new Set(labels.filter(Boolean))){
    const key=lookupKey(raw)
    if(key.length<4||key.length>220)continue
    const bucket=index.get(key)||[]
    if(!bucket.some(entry=>entry.x===x))bucket.push({kind,x,raw})
    index.set(key,bucket)
   }
  }
 }
 indexesBySnapshot.set(d,index)
 return index
}
function oneEdit(a,b){
 if(Math.abs(a.length-b.length)>1)return false
 if(a.length>b.length)return oneEdit(b,a)
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 return a.slice(i+(a.length===b.length?1:0))===b.slice(i+1)
}
function lookup(d,q,t,result){
 const key=lookupKey(q)
 if(key.length<4||key.length>220)return
 const index=publicIndex(d),entries=index.get(key)
 if(entries){
  const {kind,x}=entries[0]
  if(entries.every(e=>e.kind===kind)){
   return result(t('Matching records','പൊരുത്തമുള്ള രേഖകൾ'),t('Check the year and source. A title alone does not confirm work status.','വർഷവും ഉറവിടവും പരിശോധിക്കുക. പേര് മാത്രം പ്രവൃത്തിയുടെ നില ഉറപ്പാക്കുന്നില്ല.'),kind,entries.map(e=>e.x),x.source)
  }
  return result(t('This name occurs in multiple registers','പല പട്ടികകളിലും ഒരേ പേര്'),t('Choose the register and year before comparing amounts.','തുക താരതമ്യം ചെയ്യുന്നതിനു മുൻപ് പട്ടികയും വർഷവും നോക്കുക.'),'programmes',entries.map(({kind,x,raw})=>[kind,raw,raw,kind+' · '+(x.year||x.section||x.statement||''),kind+' · '+(x.year||x.section||x.statement||''),x.source]))
 }
 if(key.length<6||/\d|[൦-൯]/.test(key))return
 const candidates=[]
 for(const [label,bucket] of index){
  if(!/\d|[൦-൯]/.test(label)&&oneEdit(key,label)){
   const {x,raw}=bucket[0]
   candidates.push({name:raw,ml:raw,info:'Find record '+raw,info_ml:'രേഖ തിരയുക '+raw,source:x.source})
   if(candidates.length===3)break
  }
 }
 if(candidates.length)return result(t('Did you mean…','ഇതാണോ ഉദ്ദേശിച്ചത്?'),t('Choose a title to look it up.','ഒരു പേര് തിരഞ്ഞെടുക്കുക.'),'suggestions',candidates,candidates[0].source)
}
export function quality(d){
 const url='https://anasvakyathodi.github.io/openkodur/data/'
 const index=publicIndex(d),rows=[]
 const inputs=['services','civic','benefits','budget','accounts','workrecords','sulekha'].map(k=>url+k+'.json')
 function row(name,ml,count,source,info,info_ml){rows.push({name,ml,count,source,info,info_ml,checked:d.status.checked})}
 row('Search labels','തിരയാവുന്ന പേരുകൾ',index.size,url+'status.json','Rebuilt from sourced titles and codes at each data load.','രേഖകളിലെ പേരുകളും കോഡുകളും ഉപയോഗിച്ച് പുതുക്കുന്നു.')
 row('Ambiguous labels','ഒന്നിലധികം രേഖകളുള്ള പേരുകൾ',[...index.values()].filter(a=>a.length>1).length,url+'status.json','Check register, account code and year.','പട്ടികയും കോഡും വർഷവും ഉറപ്പാക്കുക.')
 for(const x of rows)x.sources=inputs
 for(const [key,en,ml] of [['signed_work_order','Signed work order','പ്രവൃത്തി ഉത്തരവ്'],['sanctioned_detailed_estimate','Detailed estimate','വിശദമായ എസ്റ്റിമേറ്റ്'],['actual_completion_date','Completion date','പൂർത്തീകരണ തീയതി']]){
  const gaps=d.workrecords.filter(x=>!x[key])
  row(en+' · unverified',ml+' · സ്ഥിരീകരിച്ചിട്ടില്ല',gaps.length,url+'workrecords.json','Missing from '+gaps.length+' of '+d.workrecords.length+' indexed project-year rows. Some schemes may not require this document.',d.workrecords.length+' രേഖകളിൽ '+gaps.length+' എണ്ണത്തിൽ ലഭ്യമല്ല. എല്ലാ പദ്ധതികൾക്കും ഇത് ബാധകമാകണമെന്നില്ല.')
 }
 for(const [k,v] of Object.entries(d.status.checks)){
  if(v.error||v.review)row(k,k,1,v.url,v.error?'Check failed. Verify the original before relying on older data.':'Source changed. Review needed.',v.error?'പരിശോധന പരാജയപ്പെട്ടു. പഴയ വിവരം ഉറപ്പാക്കുക.':'രേഖ മാറി. പരിശോധന ആവശ്യമാണ്.')
 }
 return rows
}

// Resolve short follow-ups against public place names and fiscal years.
// Only the lookup is carried forward. Answers always come from a fresh read.
export const completion=/complet(?:ed|ion|e\b)|finished|kazhinj(?!a (?:year|varsham))|theernn|poorthi|പൂർത്തി|കഴിഞ്ഞ(?! വർഷ)|തീർന്ന/i
export function followupQuery(d,input,turns){
 turns=turns||[]
 if(!turns.length&&!completion.test(input))return input
 const q=norm(input),latest=turns.at(-1)||{}
 const current=wardFor(d,input)
 const last=norm([latest.question,latest.lookup?.arguments?.query,latest.context].filter(Boolean).join(' '))
 // Read the question and lookup, never a generated answer or a list of
 // possible wards. A new subject terminates the previous ward scope.
 const contextual=/^(?:ath|ith|avide|avayil|അത|ഇത|അവി|അവയിൽ|and |of these|which |what about|how much|how many|total|എത്ര|ആകെ|zero|largest|women|men\b|202[56][-–/])/
 let previous
 for(const turn of turns.slice(-5).reverse()){
  const text=norm(turn.question||'')
  if(/panchayat|all wards|പഞ്ചായത്ത്|എല്ലാ വാർഡ/.test(text))break
  previous=wardFor(d,turn.question)||d.wards.find(w=>w.WardNumber===turn.lookup?.arguments?.ward)||wardFor(d,turn.lookup?.arguments?.query||'')||wardFor(d,(turn.context||'').split(' · ')[0])
  if(previous||!contextual.test(text))break
 }
 const ward=current||previous
 const year=s=>/2026[-–/](?:20)?27/.test(s)?'2026-27':/2025[-–/](?:20)?26/.test(s)?'2025-26':''
 const fy=year(q)||year(last)
 if(/panchayat|all wards|പഞ്ചായത്ത്|എല്ലാ വാർഡ|2020|2015/.test(q))return input
 const projects=projectWords.test(last)||/sulekha|#\d+/.test(last)
 const voters=/vot|elector|വോട്ട/.test(last)
 const pointer=contextual.test(q)||/^(?:athil|athinte|ithil|athinu|athu|അതിൽ|അതിന്റെ|ഇതിൽ|അവയിൽ|and |of these|which of|what about|how much|total|എത്ര|ആകെ|അതോ|പിന്നെ|zero|largest|women|men\b)/.test(q)
 if(!current&&projects&&!/voters?|polling|election|member|pension|budget|school code|വോട്ട|പെൻഷ/.test(q)){
  const number=q.match(/(?:^|\s|#)(\d{1,3})(?=\s|$|[?.,])/)
  if(number&&!/ward|വാർഡ|top |first |days|lakhs?|%/.test(q)&&(pointer||/^#?\d+[?.!]*$/.test(q)))
   return (fy||'2025-26')+' project '+number[1]
 }
 if(ward){
  const place=ward.Ward_Name
  if(!current&&!/2020|register|voter id|enrol|election/.test(q)){
   if(/voters?|electors?|വോട്ടർമാർ|വോട്ടർ എണ്ണം/.test(q))return place+' voters'
   if(/polling|booths?|പോളി|ബൂത്ത്/.test(q))return place+' polling stations'
   if(/ward member|member(?:ude)? (?:phone|number|contact)|member aara|മെമ്പർ|പ്രതിനിധി/.test(q))return place+' member'
  }
  const topic=topics.find(t=>new RegExp(t[1]).test(q))||(!current||!projectWords.test(q))&&topics.find(t=>new RegExp(t[1]).test(norm(latest.question+' '+(latest.lookup?.arguments?.query||''))))
  const zero=/zero|chelavilla|poojy|പൂജ്യ|ചെലവില്ല|no (?:spending|expense)|unspent/
  const list=[place,topic?.[0],zero.test(q)||(!year(q)&&zero.test(last))?'zero':'','projects',fy].filter(Boolean).join(' ')
  const nearby=/^(?:avide|അവിടെ|there|what .*there|which .*there|in that ward|ആ വാർഡ)/.test(q)
  if(!current&&nearby&&projectWords.test(q)&&!/(?:#|project |പദ്ധതി )\s*\d/.test(q)&&!/complaint|പരാതി|tender|ടെൻഡ/.test(q))return list
  if(completion.test(q)&&!/(?:#|project |പദ്ധതി )\s*\d|benefit|pension|school certificate|course|compare|versus|താരതമ്യ/.test(q)&&(projectWords.test(q)||projects&&pointer))return list
  const changing=current&&(/^(?:what about|how about|and |pinne |പിന്നെ|അപ്പൊ)/.test(q)||q===norm(place)||q===norm(ward.WardMal)||/^(?:ward|വാർഡ്)\s*\d+[?.! ]*$/.test(q))
  if(changing&&!projectWords.test(q)&&!/voters?|member|polling|school|election|benefit|pension/.test(q)){
   if(voters)return place+' voters'
   if(/booth|polling|ബൂത്ത്/.test(last))return place+' polling stations'
   if(projects)return list
  }
  if(!current&&voters&&/women|female|male|men\b|gender|സ്ത്രീ|പുരുഷ|പെൺ|penn|aanungal|വനിത/.test(q))return place+' voters'
  if(!current&&projects&&(pointer||year(q)||zero.test(q))&&!/why|reason|കാരണം|pension|scheme|benefit|election/.test(q)){
   if(zero.test(q)||year(q)||/paisa|kooduthal|ettavum|highest|amount|budgeted|ഏറ്റവും|roads?|റോഡ|total|spent|chelav|ചെലവ|ആകെ|largest|കൂടിയ/.test(q))return list
  }
  if(!current&&/^(?:and |what about |athil |avide |അവിടെ |അതിൽ )?(?:voters?|electors?|member|booths?|polling stations?|projects?|roads?|വോട്ടർമാർ|മെമ്പർ|പദ്ധതികൾ|റോഡുകൾ)[?.! ]*$/.test(q))
   return place+' '+q
 }
 if(/document|deadline|apply|last date|രേഖകൾ|അപേക്ഷ|avasana|rekha|എങ്ങനെ/.test(q)){
  const scheme=d.benefits.find(b=>last.includes(norm(b.name))||last.includes(norm(b.ml)))
  if(scheme&&!/pension|പെൻഷ|scheme/.test(q))return scheme.name+' '+q
 }
 return input
}

// A published guide, an undated link and a tender are not application windows.
export function opportunities(status,now=Date.now()){
 const today=new Date(now+19800000).toISOString().slice(0,10)
 const feeds=[],listings=[]
 for(const [name,record] of Object.entries(status.checks)){
  if(!['District jobs','District notices'].includes(name))continue
  const age=now-Date.parse(record.checked)
  const fresh=!record.error&&age>=-60000&&age<=36*3600000
  feeds.push({name,url:record.url,checked:record.checked,fresh})
  if(!fresh)continue
  for(const x of record.documents||[]){
   if(!/^\d{4}-\d{2}-\d{2}$/.test(x.expires)||x.expires<today||x.starts&&x.starts>today)continue
   listings.push({...x,feed:name})
  }
 }
 const monitored=[],changes=[]
 for(const [name,source] of Object.entries(status.watch||{})){
  const age=now-Date.parse(source.checked)
  const fresh=!source.error&&age>=-60000&&age<=36*3600000
  monitored.push({name,topic:source.topic,url:source.url,checked:source.checked,fresh})
  if(!fresh)continue
  for(const item of source.items){
   if(!item.first_seen||now-Date.parse(item.first_seen)>30*86400000||item.student_deadline<today)continue
   changes.push({...item,feed:name})
  }
 }
 changes.sort((a,b)=>b.first_seen.localeCompare(a.first_seen))
 return {today,feeds,monitored,changes,listings:listings.sort((a,b)=>a.expires.localeCompare(b.expires)),scope:'Dated listings cover district notices and recruitment. Changes are newly observed source items from the past 30 days, never confirmation of open intake or eligibility.'}
}
