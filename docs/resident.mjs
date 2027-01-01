import {wardFor,plan,sec,completion} from './engine.mjs'


export const brokenLight=q=>/street ?light|തെരുവു?വിളക്ക|സ്ട്രീറ്റ് ?ലൈറ്റ്|തെരുവ് വിളക്ക/i.test(q)&&/broken|not working|out of order|kathunnilla|kathunilla|കത്തുന്നില്ല|പ്രവർത്തിക്കുന്നില്ല|കേടായ/i.test(q)
const agePension=q=>/pension|penshan|പെൻഷ/i.test(q)&&!(/widow|disab|farmer|വിധവ|ഭിന്നശേഷി|കർഷക|unmarried|അവിവാഹിത|compare/i.test(q))&&/(?:\b(?:[6-9]\d|1\d\d)\s*(?:vaya|വയ|years?|yrs?)|old age|വാർധക്യ|വാർദ്ധക്യ)/i.test(q)
export function residentQuery(q){
 if(brokenLight(q))return 'complaint portal'
 if(agePension(q)&&!/amount|ethra|എത്ര|status|payment|തുക|സ്റ്റാറ്റസ്/i.test(q))return 'Old age pension'
 return q
}

// Render only fields from the matched public records, both offline and in /ask.
export function residentReply(d,original,resolved,r,language){
 const ml=language==='ml',t=(a,b)=>ml?b:a
 const {kind,rows}=r,x=rows?.[0]
 if(!x||/compare|versus|\bvs\b|താരതമ്യ/i.test(original))return
 const ward=wardFor(d,resolved)
 const result=(body,urls,action)=>({ai:body+' [1]',urls:[...new Set(urls.filter(Boolean))],action})
 if(brokenLight(original)&&kind==='programmes')
  return result(t('Report the faulty streetlight to Kodur Grama Panchayat. Include the road or a nearby landmark and the pole number if visible. You can prepare a PDF here or file through K-SMART.','കോഡൂർ പഞ്ചായത്തിൽ പരാതി നൽകാം. റോഡിന്റെ പേരോ അടുത്തുള്ള സ്ഥലമോ എഴുതുക. പോസ്റ്റിലെ നമ്പർ കാണാമെങ്കിൽ അതും ചേർക്കാം. ഇവിടെ PDF തയ്യാറാക്കാം അല്ലെങ്കിൽ കെ-സ്മാർട്ടിൽ പരാതി നൽകാം.'),rows.map(a=>a[5]),'complaint')
 if(kind==='programmes'&&x[1]==='K-SMART'&&/complaint|പരാതി|grievance/i.test(original))
  return result(r.note,rows.map(a=>a[5]),'complaint')
 if(kind==='benefits'&&rows.length===1){
  const field=k=>x[k+(ml?'_ml':'')]
  if(/last date|deadline|avasana|അവസാന തീയതി/i.test(original)&&field('deadline'))
   return result(field('deadline'),[x.source],'benefit')
  if(!/documents?|papers|രേഖകൾ|rekha/i.test(original)&&agePension(original)&&x.name==='Old age pension'&&residentQuery(original)===x.name)
   return result((ml?x.ml:x.name)+'\n'+field('who')+'\n\n'+t('What to bring','വേണ്ട രേഖകൾ')+'\n'+field('docs')+'\n\n'+field('deadline'),[x.source],'benefit')
 }
 if(kind==='wards'&&rows.length===1&&/member|മെമ്പർ|അംഗം|പ്രതിനിധി/i.test(original)&&/phone|contact|number|വിളി|നമ്പർ/i.test(original)){
  return result(t('Ward ','വാർഡ് ')+x.WardNumber+' · '+x.member_role+'\n'+t('I couldn’t verify a direct phone number. Open the member profile or call the Kodur office and ask for the ward member.','അംഗത്തിന്റെ ഫോൺ നമ്പർ സ്ഥിരീകരിക്കാനായില്ല. അംഗത്തിന്റെ പേജ് നോക്കാം അല്ലെങ്കിൽ കോഡൂർ പഞ്ചായത്ത് ഓഫീസിൽ വിളിച്ച് നമ്പർ ചോദിക്കാം.'),[x.profile,sec],'member')
 }
 if(kind==='wards'&&rows.length===1&&/ward number|ward no\b|ethu sthalam|which (?:ward|place)|വാർഡ് നമ്പർ|ഏത് വാർഡ്/i.test(original)&&!/member|phone|vot|2020|പഴയ/i.test(original))
  return result((ml?x.WardMal:x.Ward_Name)+t(' · Current ward ',' · നിലവിലെ വാർഡ് ')+x.WardNumber,[sec],'ward')
 if(!['projects','sulekha'].includes(kind))return
 const status=completion.test(original)
 const roads=/road|റോഡ/i.test(resolved)&&/nadann|നടന്ന|പണി|pani|what work|which roads/i.test(original)
 if(!status&&!roads)return
 const place=ward?(ml?ward.WardMal:ward.Ward_Name)+' · ':''
 const year=x.year||'2025–26'
 const index=new Map(d.workrecords.map(w=>[w.year+'#'+w.project,w]))
 const files=rows.map(p=>index.get((p.year||'2025-2026')+'#'+p.project))
 const shown=rows.slice(0,5)
 const titles=shown.map((p,i)=>'#'+p.project+' · '+(ml&&(files[i]?.title_ml||p.title)||p.short_label||p.title)).join('\n')
 const verified=files.filter(f=>f?.actual_completion_date)
 const dates=verified.slice(0,5).map(f=>'#'+f.project+' · '+f.actual_completion_date).join('\n')
 const explanation=dates?t('Verified completion dates','സ്ഥിരീകരിച്ച പൂർത്തീകരണ തീയതികൾ')+'\n'+dates:
  t('I couldn’t verify completion from these records. Spending alone can’t confirm that work finished.','ഈ രേഖകളിൽ നിന്ന് പണി പൂർത്തിയായെന്ന് ഉറപ്പിക്കാനായില്ല. അതിന് ചെലവിന്റെ കണക്ക് മാത്രം പോരാ.')
 const proof=/certificate|സർട്ടിഫിക്ക/i.test(original)
 const note=proof?t('I couldn’t verify a completion certificate here. Ask the Assistant Engineer for a copy.','പൂർത്തീകരണ സർട്ടിഫിക്കറ്റ് ഇവിടെ സ്ഥിരീകരിക്കാനായില്ല. അസിസ്റ്റന്റ് എൻജിനീയറോട് പകർപ്പ് ചോദിക്കാം.'):explanation
 const list=proof?'':'\n\n'+t('Matching project titles','പേരിൽ പൊരുത്തമുള്ള പദ്ധതികൾ')+' ('+shown.length+'/'+rows.length+')\n'+titles
 return result(place+year+'\n'+note+list,[...shown.map(p=>p.source||r.source||plan),...verified.map(f=>f.source)],'works')
}
