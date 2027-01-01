import {money} from './engine.mjs'

export function workPanel(w,t,esc,link){
 if(!w)return '<p>'+t('Awaiting document review','രേഖാ പരിശോധന ബാക്കി')+'</p>'
 const notices=w.notices.map(n=>'<div class="fundRow">'+link(n.source,n.window+' · '+t('item ','ഇനം ')+n.serial)+'<br>'+
 (n.notice_date?t('Notice ','വിജ്ഞാപനം ')+n.notice_date+' · ':'')+t('Bid deadline in archive ','ടെൻഡർ അവസാന തീയതി ')+n.bid_close_archive+(n.bid_close_time?' '+n.bid_close_time:'')+
 (n.scheduled_opening?'<br>'+t('Scheduled bid opening ','ടെൻഡർ തുറക്കാൻ നിശ്ചയിച്ചത് ')+n.scheduled_opening+(n.opening_time?' '+n.opening_time:''):'')+
 '<p><b>'+money(n.estimate_PAC_INR)+'</b> '+t('tender estimate (PAC, excluding GST and LS)','ടെൻഡർ എസ്റ്റിമേറ്റ് (PAC, GST, LS എന്നിവ ഒഴികെ)')+' · '+n.allowed_days+t(' days allowed',' ദിവസം അനുവദിച്ചു')+'</p>'+
 (n.references?t('IDs cited together ','ഒരുമിച്ച് നൽകിയ നമ്പറുകൾ ')+esc(n.references):'')+'</div>').join('')
 const refs=w.notices.map(n=>n.window+' #'+n.serial).join(', ')
 const request=t('To the Secretary, Kodur Grama Panchayat. Please supply electronic copies of the signed work or purchase order, agreement, technically sanctioned item-wise estimate with rates and revisions, final measurement book pages and completion certificate recording the actual finish date for ','കോഡൂർ ഗ്രാമപഞ്ചായത്ത് സെക്രട്ടറിക്ക്. താഴെപ്പറയുന്ന പദ്ധതിയുടെ ഒപ്പിട്ട പ്രവൃത്തി ഉത്തരവ് അല്ലെങ്കിൽ വാങ്ങൽ ഉത്തരവ്, കരാർ, സാങ്കേതികാനുമതിയുള്ള ഇനം തിരിച്ചുള്ള എസ്റ്റിമേറ്റ്, നിരക്കുകളും ഭേദഗതികളും, അളവുപുസ്തകത്തിലെ അവസാന താളുകൾ, യഥാർഥ തീയതിയുള്ള പൂർത്തീകരണ സർട്ടിഫിക്കറ്റ് എന്നിവയുടെ പകർപ്പുകൾ നൽകുക. ')+w.year+' #'+w.project+' · '+(w.title_ml||w.title)+' '+refs+' '+(w.tender_id||'')+' '+(w.boq||'')+t('. Where inapplicable or unavailable, please provide the recorded status and relevant decision or utilisation report.','. ബാധകമല്ലെങ്കിൽ അല്ലെങ്കിൽ ലഭ്യമല്ലെങ്കിൽ രേഖപ്പെടുത്തിയ നിലയും അനുബന്ധ തീരുമാനമോ വിനിയോഗ റിപ്പോർട്ടോ നൽകുക.')
 return '<section class="workPanel"><strong>'+t('Work records','പ്രവൃത്തി രേഖകൾ')+'</strong> · '+w.reviewed+
 (notices||'<p>'+t('No matching notice verified. Some schemes may not require construction records.','പൊരുത്തമുള്ള അറിയിപ്പ് കണ്ടെത്തിയില്ല. ചില പദ്ധതികൾക്ക് നിർമാണ രേഖകൾ ബാധകമാകില്ല.')+'</p>')+
 (w.notices.length?t('<p>Compare the plan amount and tender scope separately. Check revisions and funding if amounts differ.</p>','<p>പദ്ധതി അടങ്കലും ടെൻഡർ തുകയും വ്യത്യാസപ്പെടാം. പ്രവൃത്തിയുടെ പരിധിയും ഫണ്ടും ഭേദഗതികളും പരിശോധിക്കുക.</p>'):'')+
 (w.listing?'<p>'+link(w.listing,w.tender_id||t('Bid listing','ടെൻഡർ വിവരങ്ങൾ'))+' '+esc(w.boq||'')+(w.sample?'<br>'+t('Sample bid item','ടെൻഡറിലെ ഒരു ഇനം')+' · '+esc(w.sample):'')+'</p>':'')+
 (w.reported_award?'<p>'+link(w.award_listing||w.listing,t('Reported award','കരാർ നൽകിയതായി റിപ്പോർട്ട്')+' · '+w.reported_award)+(w.reported_resolution?'<br>'+t('Resolution cited ','പരാമർശിച്ച തീരുമാനം ')+esc(w.reported_resolution):'')+'</p>':'')+
 '<p>'+t('Signed order, detailed sanctioned estimate and actual completion date remain unverified.','ഒപ്പിട്ട ഉത്തരവ്, അംഗീകരിച്ച വിശദമായ എസ്റ്റിമേറ്റ്, പൂർത്തിയായ തീയതി എന്നിവ സ്ഥിരീകരിച്ചിട്ടില്ല.')+'</p>'+
 '<details><summary>'+t('Request these records','രേഖകൾ ചോദിക്കാനുള്ള കരട്')+'</summary><p>'+esc(request)+'</p><a download="Kodur-'+w.year+'-'+w.project+'.txt" href="data:text/plain;charset=utf-8,'+encodeURIComponent(request)+'">'+t('Save draft','കരട് സേവ് ചെയ്യുക')+' ↓</a></details></section>'
}
