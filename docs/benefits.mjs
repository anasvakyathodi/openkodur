const paths=[
'M12 21S3 15 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6-9 12-9 12ZM6 12h3l2-4 2 7 2-3h3',
'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 6 0 0 1 16 0',
'M10 6a2 2 0 1 0 0-4 2 2 0 1 0 0 4ZM10 9l1 5h6l3 6M7 11a6 6 0 1 0 8 7M11 10h5',
'M12 21v-7C6 14 3 11 3 6c6 0 9 3 9 8 0-7 3-10 9-10 0 7-3 10-9 10',
'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0 0v7m-3-3h6',
'M3 7h18v13H3zM9 7V4h6v3M3 12q9 4 18 0M12 12v4',
'M9 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm6 0a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z',
'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7',
'M12 5C0-2 4 14 6 19s4-4 6-4 4 9 6 4S24-2 12 5Z']
export const icon=d=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+d+'"/></svg>'
const checks=new Set()
let selected=0,group=0,query=''
export function benefits({top,out,D,esc,t,link}){
 const schemes=D.benefits
 const requested=new URLSearchParams(location.hash.split('?')[1]).get('scheme')
 if(requested!==null&&/^\d+$/.test(requested)&&schemes[+requested]){
  selected=+requested;group=0;query='';history.replaceState(null,'','#benefits')
 }
 const groups=[['All','എല്ലാം'],['Seniors','വയോജനങ്ങൾ',0,8],['Women','വനിതകൾ',1,4,6],['Disability','ഭിന്നശേഷി',2,7],['Workers','തൊഴിലാളികൾ',3,5],['Students','വിദ്യാർഥികൾ',7]]
 const notice=top.innerHTML.slice(top.innerHTML.indexOf('</h1>')+5)
 top.innerHTML='<div class="banner"><h1>'+t('Find your benefits','ആനുകൂല്യങ്ങൾ')+'</h1><p>'+t('Check eligibility, documents and application dates.','അർഹതയും ആവശ്യമായ രേഖകളും അപേക്ഷാ തീയതിയും അറിയാം.')+'</p><label class="lookup">'+icon('M17 17l5 5M18 10a8 8 0 1 0-16 0 8 8 0 1 0 16 0')+'<input id="filter" type="search" aria-label="'+t('Search benefits','ആനുകൂല്യങ്ങൾ തിരയുക')+'" placeholder="'+t('Search benefits…','ആനുകൂല്യങ്ങൾ തിരയുക…')+'" value="'+esc(query)+'"></label></div>'+notice+'<div class="categories">'+groups.map(([en,ml],i)=>'<button data-group="'+i+'">'+t(en,ml)+'</button>').join('')+'</div>'
 const input=top.querySelector('#filter')
 const mark=i=>'<span class="symbol tone'+(i%5)+'">'+icon(paths[i]||paths[0])+'</span>'
 const title=i=>esc(t(schemes[i].name,schemes[i].ml))
 const mobile=matchMedia('(max-width:760px)')
 function detail(i){
  const x=schemes[i],local=x.office.startsWith('Kodur')
  return '<article class="guide" id="guide"><div class="schemeTitle">'+mark(i)+'<div><small>'+t(local?'Kodur Grama Panchayat':'District Social Justice Office',local?'കോഡൂർ ഗ്രാമപഞ്ചായത്ത്':'ജില്ലാ സാമൂഹ്യനീതി ഓഫീസ്')+'</small><h2>'+title(i)+'</h2></div></div><h3>'+t('Who can apply?','ആർക്കൊക്കെ അപേക്ഷിക്കാം?')+'</h3><p>'+esc(t(x.who,x.who_ml))+'</p><div class="timing">'+icon('M4 5h16v16H4zM4 10h16M8 3v4m8-4v4')+'<div><b>'+t('When to apply','അപേക്ഷാ തീയതി')+'</b><div>'+esc(t(x.deadline,x.deadline_ml))+'</div></div></div><h3>'+t('Documents to prepare','ആവശ്യമായ രേഖകൾ')+'</h3>'+t(x.docs,x.docs_ml).split(/, /).map((d,j)=>'<label class="task"><input type="checkbox" data-check="'+i+'-'+j+'" '+(checks.has(i+'-'+j)?'checked':'')+'>'+esc(d)+'</label>').join('')+'<div class="actions">'+(local?'<a class="phone" href="tel:+914832868756">'+t('Call','വിളിക്കുക')+' 0483 2868756</a>':'')+link(x.source,t('Official guide','ഔദ്യോഗിക രേഖ'))+'</div><small>'+t('Checked ','പരിശോധിച്ചത് ')+esc(x.checked)+' · '+t('Do not submit documents here.','ഇവിടെ രേഖകൾ നൽകരുത്.')+'</small></article>'
 }
 function draw(toggle=false){
  top.querySelectorAll('[data-group]').forEach((b,i)=>b.setAttribute('aria-pressed',i===group))
  const ids=schemes.map((_,i)=>i).filter(i=>(!group||groups[group].includes(i))&&Object.values(schemes[i]).join(' ').normalize().toLowerCase().includes(query.trim().normalize().toLowerCase()))
  if(!ids.includes(selected)&&!(toggle&&selected===-1))selected=ids[0]??-1
  const list=ids.map(i=>'<div><button class="scheme" data-scheme="'+i+'" aria-expanded="'+(i===selected)+'">'+mark(i)+'<span>'+title(i)+'</span>'+icon('M9 5l7 7-7 7')+'</button>'+(i===selected&&mobile.matches?detail(i):'')+'</div>').join('')
  out.innerHTML=ids.length?'<div class="finder"><div><h2>'+t('Benefit guides','പദ്ധതികൾ')+' <span>'+ids.length+'</span></h2><div class="schemeList">'+list+'</div></div>'+(!mobile.matches?detail(selected):'')+'</div>':'<div class="panel">'+t('No matches. ','ഫലങ്ങളില്ല. ')+'<button id="clearSearch">'+t('Clear filters','ഫിൽട്ടർ നീക്കുക')+'</button></div>'
 }
 input.oninput=()=>{query=input.value;draw()}
 top.querySelector('.categories').onclick=e=>{const b=e.target.closest('button');if(b){group=+b.dataset.group;draw()}}
 out.onclick=e=>{
  const b=e.target.closest('[data-scheme]')
  if(b){const i=+b.dataset.scheme;selected=mobile.matches&&i===selected?-1:i;draw(true);const item=out.querySelector('[data-scheme="'+i+'"]');item.focus({preventScroll:true});if(mobile.matches||out.getBoundingClientRect().top<0)item.scrollIntoView({block:mobile.matches?'start':'nearest'});if(!mobile.matches&&out.getBoundingClientRect().top<0)out.scrollIntoView()}
  if(e.target.id==='clearSearch'){group=0;input.value=query='';draw();input.focus()}
  if(e.target.dataset.check)checks[e.target.checked?'add':'delete'](e.target.dataset.check)
 }
 mobile.onchange=()=>draw()
 draw()
 return ()=>{mobile.onchange=null;out.onclick=null}
}
