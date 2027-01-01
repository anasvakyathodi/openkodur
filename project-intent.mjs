// Resolve explicit identifiers before asking a model to infer search terms.
// Never treat a ward, amount, duration or year as a project number.
export function projectIntent(question,history){
 const parse=s=>{
  const number=s.match(/(?:\bproject(?:\s*(?:no\.?|number))?\s*#?|പദ്ധതി\s*(?:നമ്പർ)?\s*#?|(?:^|\s)#)\s*(\d{1,3})\b/i)
  const fy=s.match(/\b(2025[-–/](?:20)?26|2026[-–/](?:20)?27)\b/)
  if(!number||!fy)return
  return {project:+number[1],year:fy[1].startsWith('2025')?'2025-2026':'2026-2027'}
 }
 const mapping=question.match(/\bG\d{4,}(?:#\d+)?\b/i)
 if(mapping)return {name:'project_mappings',arguments:{query:mapping[0]}}
 const trace=/carry.?forward|spill.?over|തുടർപദ്ധതി|zero|പൂജ്യ|chelavilla|ചെലവില്ല/i.test(question)
 let args=parse(question)
 if(!args&&/^(?:ath|ith|അത|ഇത|when|how much|what about|was it|is it|did it|and |എത്ര|എപ്പോൾ)/i.test(question)&&!/(?:\d|ward|project|പദ്ധതി|വാർഡ്)/i.test(question.replace(/2026[-–/](?:20)?27/,'').trim())&&(!/2026[-–/](?:20)?27/.test(question)||trace)){
  for(const turn of history.slice().reverse()){
   args=parse(turn.question)
   if(args)break
   if(!/^(?:ath|ith|അത|ഇത|and |when|how much|what about)/i.test(turn.question))break
  }
 }
 if(!args)return
 const {project,year}=args
 if(year==='2025-2026'&&trace)return {name:'followup',arguments:{project}}
 const tender=/tender|estimate|notice|duration|work order|ടെൻഡ|എസ്റ്റിമേറ്റ്|കാലാവധി/i.test(question)
 const amount=/outlay|spen|spent|expense|chelav|paisa|budget|വിഹിതം|ചെലവ|അടങ്കൽ/i.test(question)
 if(!/full|details|status|complete|എല്ലാ|വിവര/i.test(question)){
  if(tender&&!amount)return {name:'workrecords',arguments:args}
  if(amount&&!tender&&year==='2025-2026')return {name:'projects',arguments:{project}}
 }
 return {name:'project_context',arguments:args}
}

// Resolve stable, public entities using the registers, including short
// Manglish follow-ups. Other requests stay with the model's planner.
export function entityIntent(d,question,history){
 const q=question.toLowerCase()
 if(/data quality|data gaps|missing documents|label.{0,20}(check|parishodh)|ഡാറ്റാ ഗുണനിലവാരം/.test(q))return {name:'quality',arguments:{}}
 if(/(?:openkodur|data|source|ഡാറ്റ|ഉറവിട).{0,35}(?:update|refresh|fail|checked|പുതുക്ക|പരിശോധി)|last (?:refresh|update)/.test(q))return {name:'status',arguments:{}}
 if(/annual accounts|balance sheet|വാർഷിക കണക്ക/.test(q)){
  const heads=d.accounts.filter(r=>r.name?.length>5&&q.includes(r.name.toLowerCase()))
  if(heads.length===1)return {name:'accounts',arguments:{query:heads[0].name}}
 }
 const prior=history.at(-1)
 const refers=/^(?:athil|athinte|athinu|athin|athu|ithil|ithu|avayil|അതിൽ|അതിന്റെ|അതിന്|അത്|അവയിൽ|ഇതിൽ|of these|which of them|does it|for it|when was it|what is its|and how|and what|how many of|phone number|ethra vote margin|kazhinja varsham)/iu
 if(prior&&refers.test(q)&&!/(?:ward|വാർഡ്|project|പദ്ധതി|#\d|202[0-9])/.test(q)){
  const previous=prior.lookup
  if(previous&&['wards','places','benefits','programmes','evidence','polling_stations','civic','services','elections','budget','accounts','quality','status','sulekha','priorities','project_mappings','workrecords','project_context','followup','projects'].includes(previous.name))
   return previous
 }
 // Match full locality pairs in the evidence register before trying a single ward.
 if(/evidence|theliv|shared|തെളിവ്/.test(q)){
  const rows=d.evidence.filter(x=>x.area.includes('•')&&x.area.toLowerCase().split('•').every(part=>q.includes(part.trim())))
  if(rows.length===1)return {name:'evidence',arguments:{query:rows[0].id}}
 }
 const ward=Number(q.match(/(?:ward|വാർഡ്)\s*(\d{1,2})\b/)?.[1])||d.wards.slice().sort((a,b)=>b.Ward_Name.length-a.Ward_Name.length).find(w=>q.includes(w.Ward_Name.toLowerCase())||q.includes(w.WardMal))?.WardNumber
 if(ward&&ward<=23){
  if(/suggest|priority|propos|nirdesh|നിർദേശ|നിർദ്ദേശ/.test(q)){
   const locality=d.wards.find(w=>w.WardNumber===ward)?.Ward_Name
   if(locality&&d.priorities.some(x=>x.scope.toLowerCase()===locality.toLowerCase()))return {name:'priorities',arguments:{query:locality}}
  }
  const fy=q.match(/202[56][-–/](?:20)?2[67]/)
  if(fy&&/sulekha|സുലേഖ/.test(q)&&!/project\s*#?\d+/.test(q)){
   const w=d.wards.find(w=>w.WardNumber===ward)
   if(w)return {name:'sulekha',arguments:{year:fy[0].startsWith('2026')?'2026-2027':'2025-2026',query:w.WardMal}}
  }
  const election=q.match(/\b(2020|2025)\b/)
  if(election&&/(?:ward|വാർഡ്)/.test(q)&&/electio|jayich|winner|തിരഞ്ഞെടുപ്പ്|ജയിച്ച/.test(q))return {name:'elections',arguments:{ward,year:+election[1]}}
  if(/booth|polling|ബൂത്ത്|പോളിം/.test(q))return {name:'polling_stations',arguments:{ward}}
  if(/\bmap(?:il)?\b|openstreetmap|ഭൂപട/.test(q)&&!/project|road/.test(q))return {name:'places',arguments:{ward}}
  if(/voter|elector|വോട്ടർമാ/.test(q)&&!/2020|election|jayich/.test(q))return {name:'wards',arguments:{ward}}
 }
 if(/pension|പെൻഷ/.test(q)&&/old age|vardh?ak|vayojana|senior|വാർധ|വാർദ്ധ/.test(q)&&!/widow|വിധവ|compare/.test(q))return {name:'benefits',arguments:{query:'Old age pension'}}
 const unique=rows=>rows.filter(x=>[x.name,x.ml].some(label=>label?.length>4&&q.includes(label.toLowerCase())))
 const programmes=unique(d.programmes.map(x=>({name:x[1],ml:x[2]}))).filter(x=>x.name.includes(' '))
 if(programmes.length===1)return {name:'programmes',arguments:{query:programmes[0].name}}
 const offices=unique(d.civic)
 if(offices.length===1&&/office|contact|phone|bandhapped|വിളി|ബന്ധപ്പെട/.test(q))return {name:'civic',arguments:{query:offices[0].name}}
 const code=q.match(/\b\d{5,8}\b/)?.[0]
 if(code&&/budget|ബജറ്റ്/.test(q)&&d.budget.some(x=>x.account_code===code))return {name:'budget',arguments:{query:code}}
 if(code&&/school|സ്കൂൾ/.test(q)&&d.services.some(x=>x.id==='school-'+code))return {name:'services',arguments:{query:code}}
}
