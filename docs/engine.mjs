export const names=['projects','wards','places','benefits','programmes','evidence','status','followup','sulekha','priorities','workrecords'];
export const sec='https://www.sec.kerala.gov.in/public/cnstncy/wd/6bf5f539-c1f4-4ae6-8a0a-a44529305447',gp='https://kodurpanchayat.lsgkerala.gov.in/en/',plan='https://cdn.web.lsgkerala.gov.in/G100605/public-files/2026-05/Report.pdf';
export const money=n=>'₹'+n.toLocaleString('en-IN');
const norm=s=>s.normalize('NFC').toLowerCase().replace(/[൦-൯]/g,x=>String(x.charCodeAt(0)-3430)).replace(/valiyaad|valiyadu|valiyath\b|വലിയാട/g,'valiyad').replaceAll('valiyad്','valiyad').replace(/\s+/g,' ').trim();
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
export function ask(D,input,lang='auto',evidenceId){
 let q=norm(input),ml=lang==='ml'||(lang==='auto'&&/[ഀ-ൿ]/.test(input)),t=(e,m)=>ml?m:e;
 const result=(title,note='',kind='',rows=[],source='')=>({title,note,kind,rows,source,language:ml?'ml':'en'});
 const unavailable=()=>result(t('No verified answer for that question','സ്ഥിരീകരിച്ച മറുപടി ലഭ്യമല്ല'),t('Try a ward name, a project number or a topic such as drinking water.','വാർഡ് പേര്, പദ്ധതി നമ്പർ അല്ലെങ്കിൽ കുടിവെള്ളം പോലുള്ള വിഷയം ചോദിക്കുക.'));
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
  const a=D.priorities.filter(x=>/valiyad|വലിയാ|ward 13/.test(q)?x.scope==='Valiyad':/panchayat|പഞ്ചായത്ത/.test(q)?x.scope==='Kodur':true)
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
  if(ward&&!/valiyad/.test(q)&&!explicit&&!id)return result(t('Search by place or project','സ്ഥലമോ പദ്ധതി നമ്പറോ നൽകുക'),t('Tender records do not establish complete ward allocations.','ടെൻഡർ രേഖകൾ മുഴുവൻ വാർഡ് വിഹിതവും വ്യക്തമാക്കുന്നില്ല.'))
  const a=D.workrecords.filter(x=>(!year||x.year===year)&&(id?[x.tender_id,x.boq?.split('.')[0],...x.notices.map(n=>n.window)].some(s=>s?.toLowerCase()===id):number?x.project===+number[1]:x.notices.length)&&(!/valiyad/.test(q)||norm(x.title+' '+x.title_ml).includes('valiyad')))
  if(!a.length)return unavailable()
  if(number&&!id&&!year&&a.length>1)return result(t('Choose the financial year','സാമ്പത്തിക വർഷം തിരഞ്ഞെടുക്കുക'),t('This project number occurs in both years. Check the titles before comparing.','രണ്ടു വർഷത്തിലും ഈ നമ്പറുണ്ട്. പേരുകൾ പരിശോധിക്കുക.'),'workrecords',a)
  return result(t('Work records','പ്രവൃത്തി രേഖകൾ')+' · '+a.length,t('Reviewed 1 Jan 2027. No signed order, sanctioned itemised estimate or actual completion date verified. Tender periods and reported awards do not prove completion. Filter by year, project number, tender ID or Valiyad.','പരിശോധന 1 ജനുവരി 2027. ഒപ്പിട്ട ഉത്തരവ്, വിശദമായ അംഗീകൃത എസ്റ്റിമേറ്റ്, പൂർത്തിയായ തീയതി എന്നിവ സ്ഥിരീകരിച്ചിട്ടില്ല. ടെൻഡർ കാലാവധിയും കരാർ വിവരവും പൂർത്തീകരണത്തിന് തെളിവല്ല. വർഷം, പദ്ധതി നമ്പർ, ടെൻഡർ നമ്പർ, വലിയാട് എന്നിവ ഉപയോഗിച്ച് തിരയാം.'),'workrecords',a,a[0].notices[0]?.source||a[0].source)
 }
 const track=/carry|carried|follow.?up|spill.?over.*2026|തുടർപദ്ധതി|തുടർ പദ്ധതി|സ്പിൽ.*2026/.test(q)
 if(track||(/why|എന്തുകൊണ്ട്|കാരണം/.test(q)&&/zero|പൂജ്യ|ചെലവ|spen|expense|₹0/.test(q))){
  const a=D.followup.filter(x=>number?x.project===+number[1]:/valiyad|വലിയാ/.test(q)?/Valiyad/i.test(x.short_label):true)
  if(!a.length)return unavailable()
  return result(t('Zero spending · '+a.length+' reviewed','ചെലവ് പൂജ്യം · '+a.length+' പരിശോധനകൾ'),t('2025–26 → 2026–27. Matching names alone cannot confirm carryover. No official reason verified. Ask for the revised ID, work order and bill dates.','പേര് മാത്രം കൊണ്ട് തുടർച്ച ഉറപ്പിക്കാനാവില്ല. ഔദ്യോഗിക കാരണം ലഭിച്ചിട്ടില്ല. പുതിയ നമ്പറും പ്രവൃത്തി ഉത്തരവും ബിൽ തീയതികളും ചോദിക്കുക.'),'followup',a,portal)
 }
 if(/2026[-–/](?:20)?27/.test(q)&&!/(budget|ബജറ്റ്|audit)/.test(q)){
  let a=D.sulekha.filter(x=>x.year==='2026-2027'&&(!number||x.project===+number[1])&&(!/valiyad|വലിയാ/.test(q)||x.title.includes('വലിയാട'))&&(!/zero|പൂജ്യ/.test(q)||!x.spent_INR)&&(!/road|റോഡ/.test(q)||x.title.includes('റോഡ')))
  if(!a.length)return unavailable()
  return result('2026–27 · '+a.length+t(' approved projects',' അംഗീകൃത പദ്ധതികൾ'),t('Sulekha · Malayalam titles. Filters cover ID, Valiyad, roads and zero spending only.','സുലേഖ · നമ്പർ, വലിയാട്, റോഡ്, പൂജ്യം ചെലവ് എന്നിവ മാത്രം തിരയാം.'),'sulekha',a,portal)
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
 const day=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'}),items=D.status.documents.filter(x=>x.expires>=day)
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
 const wn=q.match(/(?:ward|വാർഡ(?:്|ു)?|വാർഡ്)\s*(?:no\.?|number|നമ്പർ|#)?\s*(\d{1,2})\b|(\d{1,2})\s*(?:ാം|th|nd|st|rd)?\s*(?:ward|വാർഡ്)/);
 const no=Number(wn?.[1]||wn?.[2]);
 let w=D.wards.find(x=>q.includes(norm(x.Ward_Name))||q.includes(norm(x.WardMal))||q.includes(norm(x.WardMal).replace(/്$/,'')));
 if(!w&&/valiyad|വലിയാ[ടട്ട]|വലിയാ[ട]്/.test(q))w=D.wards[12];
 if(!w&&/ചേളൂ|ചെളൂ/.test(q))w=D.wards[11];
 if(!w&&/east kodoor|ഈസ്റ്റ് കോഡൂ/.test(q))w=D.wards[9];
 if(no===10&&!w&&!old&&!/current|now|ഇപ്പോ|നിലവ/.test(q))return result(t('Which Ward 10?','ഏത് പത്താം വാർഡ്?'),t('Today it is East Kodur. In 2020 it was Valiyad, now Ward 13. Choose a name.','ഇപ്പോൾ ഈസ്റ്റ് കോഡൂർ. 2020ൽ വലിയാട് ആയിരുന്നു. വലിയാട് ഇപ്പോൾ വാർഡ് 13. പേര് തിരഞ്ഞെടുക്കുക.'),'choose',[D.wards[9],D.wards[12]],sec);
 if(no&&!w)w=old?(no===10?D.wards[12]:no===8?D.wards[9]:null):D.wards[no-1];
 if(wn&&!w)return unavailable();
 if(w&&no&&no!==w.WardNumber&&!(no===10&&w.WardNumber===13)&&!(no===8&&w.WardNumber===10))return unavailable();
 if(!w&&!/my ward|എന്റെ വാർഡ/.test(q)&&/ward|വാർഡ/.test(q)&&!wn&&!/all wards|എല്ലാ വാർഡ/.test(q))return unavailable();
 const loc=w?(ml?w.WardMal:w.Ward_Name):'';
 const hint=w?.WardNumber===13?t('Valiyad is Ward 13 today and was Ward 10 in 2020. ','വലിയാട് ഇപ്പോൾ വാർഡ് 13, 2020ൽ വാർഡ് 10. '):'';
 const topic=topics.find(x=>new RegExp(x[1]).test(q)), rx=topic?new RegExp(topic[2],'i'):null;
 const zero=/zero|no (?:booked )?(?:spend|expend)|unspent|not spent|പൂജ്യ|ചെലവില്ല|ചെലവാകാത്ത|ചെലവഴിക്കാത്ത|ചെലവഴിച്ചിട്ടില്ല|ചെലവ് (?:രേഖപ്പെടുത്താത്ത|ഇല്ല|പൂജ്യം|വരാത്ത|ചെയ്യാത്ത|0)|chelavil|chelavilla/.test(q);
 const num=q.match(/(?:project|പദ്ധതി|പ്രോജക്റ്റ്|പ്രോജക്ട്)\s*(?:no\.?|number|നമ്പർ|#)?\s*(\d{1,3})(?!\d)|^#?(\d{1,3})$/);
 const ev=/complaint|issue|news|audit|പരാതി|ഓഡിറ്റ്|വാർത്ത|പ്രശ്ന|evidence|tender|ടെൻഡ|jjm|ജലജീവ|flood|പ്രളയ|വെള്ളപ്പൊക്ക|ക്ഷാമ/.test(q);
 const spending=/project|പദ്ധതി|പദ്ധതിക|ചെലവ|ഫണ്ട്|പണം|പണി|വികസന|spen|fund|allocat|budget|ബജറ്റ്|works|plan|chelav|padhathi/.test(q);
 if(/population|ജനസംഖ്യ/.test(q))return w?result(t('Current ward population unavailable','നിലവിലെ വാർഡ് ജനസംഖ്യ ലഭ്യമല്ല'),t('Voters do not represent all residents.','വോട്ടർമാരുടെ എണ്ണം ജനസംഖ്യയ്ക്ക് തുല്യമല്ല.')):result(t('45,472 residents in 2011','2011ൽ 45,472 പേർ'),t('Kodur panchayat · historical population','കോഡൂർ പഞ്ചായത്ത് · പഴയ ജനസംഖ്യ'),'',[],gp);
 if(/my ward|എന്റെ വാർഡ/.test(q)&&!w)return result(t('Which ward?','ഏത് വാർഡ്?'),t('Enter a ward name.','വാർഡിന്റെ പേര് നൽകുക.'));
 if(/2026[-–/]27|2026[-–/]2027|2024[-–/]25|2023[-–/]24/.test(q)&&!ev){
 let year=q.slice(q.search(/202[346]/),q.search(/202[346]/)+4);
 const a=D.evidence.filter(x=>x.date.startsWith(year)&&(!w||x.area.toUpperCase().includes(w.Ward_Name))&&(!rx||rx.test(x.finding)));
 return result(t('Full project ledger unavailable for '+year,t('','ഈ വർഷത്തെ പൂർണ പദ്ധതി പട്ടിക ലഭ്യമല്ല')),t('Related dated records only.','ബന്ധപ്പെട്ട രേഖകൾ മാത്രം.'),'evidence',a);
 }
 if(w&&!num&&!ev&&!zero&&(!topic&&!spending||/member|മെമ്പർ|അംഗം|പ്രതിനിധി|വോട്ട|elector|voter|വാർഡ് നമ്പർ|ward number/.test(q)))return result(loc+' · '+t('Ward ','വാർഡ് ')+w.WardNumber,hint+((/member|മെമ്പ|അംഗം|പ്രതിനിധി/.test(q))?w.member_role:fmt(w.electors)+t(' registered electors.',' വോട്ടർമാർ.')),'wards',[w],sec);
 if(/വോട്ട|elector|voter/.test(q)&&!w)return result(fmt(D.wards.reduce((s,x)=>s+x.electors,0))+t(' registered electors',' വോട്ടർമാർ'),t('Kodur · 23 wards. Registered voters exclude children and other unregistered residents.','കോഡൂർ · 23 വാർഡുകൾ. വോട്ടർമാരുടെ എണ്ണം ജനസംഖ്യയല്ല.'),'wards',D.wards,sec);
 if(/near|place|അടുത്ത|സമീപ|bus stop|ബസ്|എവിടെ|where is|location/.test(q)&&!num&&!ev){
 const near=w?.WardNumber===13&&/near|അടുത്ത|സമീപ/.test(q)
 const a=D.places.filter(x=>(near?x.pin_m<=1000:!w||x.ward===w.WardNumber)&&(!rx||rx.test(x.kind+' '+x.name))).sort((a,b)=>a.pin_m-b.pin_m);
 return result(a.length+t(' mapped places',' സ്ഥലങ്ങൾ'),(near?t('Within 1 km, including nearby wards. ','ഒരു കിലോമീറ്ററിനുള്ളിൽ, സമീപ വാർഡുകൾ ഉൾപ്പെടെ. '):'')+t('Straight-line metres from the Valiyad pin. Coverage is incomplete.','വലിയാട് പിൻ മുതൽ നേർരേഖാ ദൂരം. പട്ടിക അപൂർണം.'),'places',a,'https://www.openstreetmap.org/copyright')}
 let match=x=>!w||new RegExp('\\b'+w.Ward_Name+'\\b','i').test(x);
 if(ev){let a=D.evidence.filter(x=>match(x.area)&&(!rx||rx.test(x.finding+' '+x.ml)));return result(a.length+t(' dated records',' രേഖകൾ'),t('Check dates and current status. These are selected reports.','തീയതിയും ഇപ്പോഴത്തെ സ്ഥിതിയും പരിശോധിക്കുക. തിരഞ്ഞെടുത്ത റിപ്പോർട്ടുകൾ മാത്രം.'),'evidence',a)}
 if(!topic&&!spending&&!zero&&!num&&!w)return unavailable();
 if(/budget|ബജറ്റ്/.test(q)&&!w&&!num&&!/2025/.test(q))return result(t('2026–27 budget','2026–27 ബജറ്റ്'),t('Estimates only.','പ്രതീക്ഷിത തുക മാത്രം.'),'evidence',D.evidence.filter(x=>x.date==='2026–27'));
 if(!w&&!num&&!zero&&spending&&!topic&&!/kodur|കോഡൂ|panchayat|മൊത്ത|എത്ര|total|all projects|^projects?$|plan expenditure|2025|എല്ലാ/.test(q))return unavailable();
 if(/contractor|corrupt|അഴിമതി|കരാറുകാര|completed|പൂർത്തിയായ|\bpending|stolen/.test(q))return unavailable();
 let a=D.projects.filter(p=>num?p.project===Number(num[1]||num[2]):match(p.short_label)&&(!rx||rx.test(p.short_label))&&(!zero||!p.spent_INR));
 if(!a.length)return unavailable();
 let spent=a.reduce((s,p)=>s+p.spent_INR,0),planned=a.reduce((s,p)=>s+p.outlay_INR,0);
 const title=num?'#'+a[0].project+' · '+money(spent)+t(' spent',' ചെലവ്'):a.length+t(zero?' projects with zero booked expenditure':' matching projects',zero?' പദ്ധതികളിൽ ചെലവ് പൂജ്യം':' പദ്ധതികൾ');
 let note='2025–26 · '+hint+(w&&!num?t('Place-name matches only. The report gives no ward total. ','പേരുള്ള പദ്ധതികൾ മാത്രം. വാർഡിന്റെ മൊത്തം തുക റിപ്പോർട്ടിലില്ല. '):t('Planned ','അടങ്കൽ ')+money(planned)+t(' · spent ',' · ചെലവ് ')+money(spent)+'. ')+(zero||!spent?t('A zero entry does not prove work never started.','പൂജ്യം ചെലവ് എന്നത് പണി തുടങ്ങിയില്ല എന്നതിന് തെളിവല്ല.'):'');
 return result(title,note,'projects',a,num?a[0].source:plan+'#page=24')
}
const fmt=n=>n.toLocaleString('en-IN');
