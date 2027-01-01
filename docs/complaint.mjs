// Render with the browser's Malayalam shaping engine. No draft values leave the device.
function pdf(pages){
 const parts=[],offsets=[0]
 let length=0
 function put(x){const bytes=typeof x==='string'?new TextEncoder().encode(x):x;parts.push(bytes);length+=bytes.length}
 function obj(id,body,stream){offsets[id]=length;put(id+' 0 obj\n'+body);if(stream){put('\nstream\n');put(stream);put('\nendstream')}put('\nendobj\n')}
 put('%PDF-1.4\n')
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>')
 obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] >>')
 pages.forEach((data,i)=>{
  const n=3+3*i
  obj(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>')
  obj(n+1,'<< /Type /XObject /Subtype /Image /Width 1488 /Height 2105 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+data.length+' >>',data)
  const op='q 595 0 0 842 0 0 cm /Im Do Q'
  obj(n+2,'<< /Length '+op.length+' >>',op)
 })
 const end=length
 put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
 for(const offset of offsets.slice(1))put(String(offset).padStart(10,'0')+' 00000 n \n')
 put('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+end+'\n%%EOF')
 return new Blob(parts,{type:'application/pdf'})
}
async function create(blocks,t){
 await Promise.all(['Inter','Malayalam'].map(f=>document.fonts.load('32px '+f)))
 const canvas=document.createElement('canvas');canvas.width=1488;canvas.height=2105
 const c=canvas.getContext('2d'),pages=[]
 let y
 function font(size,bold){c.font=(bold?'650 ':'400 ')+size+'px Inter, Malayalam, sans-serif';c.fillStyle=bold?'#104f40':'#1a3029'}
 function start(){
  c.fillStyle='#fff';c.fillRect(0,0,1488,2105)
  font(27,true);c.fillText(t('RESIDENT COMPLAINT  /  DRAFT','പൊതുജന പരാതി  /  കരട്'),120,112)
  c.fillText(new Date().toLocaleDateString('en-GB'),1160,112)
  c.fillRect(120,145,1248,3);y=225
 }
 function finish(){
  font(23,false);c.fillText(t('Prepared using OpenKodur. No complaint has been filed.','OpenKodur വഴി തയ്യാറാക്കിയ കരട്. പരാതി സമർപ്പിച്ചിട്ടില്ല.'),120,2010)
  c.fillText(String(pages.length+1),1320,2010)
  pages.push(Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.94).split(',')[1]),s=>s.charCodeAt(0)))
 }
 start()
 for(const [text,bold=false,size=32] of blocks){
  const set=()=>font(size,bold)
  set()
  function line(value){
   if(y>(bold?1820:1910)){finish();start();set()}
   c.fillText(value,120,y);y+=size*1.72
  }
  for(const para of text.split(/\n+/)){
   let str=''
   for(const word of para.trim().split(/\s+/)){
    if(c.measureText(str+' '+word).width>1235&&str){line(str);str=''}
    if(c.measureText(word).width>1235){
     for(const {segment} of new Intl.Segmenter().segment(word)){
      if(c.measureText(str+segment).width>1235){line(str);str=''}
      str+=segment
     }
    }else str+=(str?' ':'')+word
   }
   if(str)line(str)
  }
  y+=20
 }
 finish()
 return pdf(pages)
}
export function complaints(D){
 const dialog=document.createElement('dialog')
 dialog.id='complaint';dialog.setAttribute('aria-labelledby','complaintTitle');document.body.append(dialog)
 let selected
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-complaint]')
  if(!b)return
  selected=D.evidence.find(x=>x.id===b.dataset.complaint)
  const ml=(b.dataset.lang||document.documentElement.lang)==='ml',t=(a,b)=>ml?b:a
  const kind=['records','application'].includes(b.dataset.type)?b.dataset.type:'complaint'
  const title=kind==='records'?t('Records request','രേഖകൾക്കുള്ള അപേക്ഷ'):kind==='application'?t('Application','അപേക്ഷ'):t('Complaint','പരാതി')
  dialog.innerHTML='<form autocomplete="off"><div class="flex"><h2 id="complaintTitle">'+title+'</h2><button type="button" class="close" aria-label="'+t('Close','അടയ്ക്കുക')+'">×</button></div><p>'+t('For the Secretary, Kodur Grama Panchayat. Keep names, phone numbers and ID numbers out of this form. Fill them in by hand.','കോഡൂർ ഗ്രാമപഞ്ചായത്ത് സെക്രട്ടറിക്ക്. പേര്, ഫോൺ, തിരിച്ചറിയൽ നമ്പർ എന്നിവ ഇവിടെ എഴുതരുത്. ആവശ്യമെങ്കിൽ പ്രിന്റിൽ പൂരിപ്പിക്കുക.')+'</p><label>'+t('Location','സ്ഥലം')+'<input name="place" required maxlength="140" placeholder="'+t('Ward, road or landmark','വാർഡ്, റോഡ് അല്ലെങ്കിൽ സമീപസ്ഥലം')+'"></label><label>'+title+'<textarea name="issue" rows="4" required maxlength="1000" placeholder="'+t('What you observed, when and how it affects people','നേരിട്ട് കണ്ട പ്രശ്നം, തീയതി, ആളുകൾക്ക് ഉണ്ടാകുന്ന ബുദ്ധിമുട്ട്')+'"></textarea></label><label>'+t('What action do you want?','എന്ത് നടപടി വേണം?')+'<textarea name="action" rows="3" required maxlength="500"></textarea></label><div class="ref"></div><p>'+t('Review before downloading. Take the PDF to an Akshaya centre and ask for help filing. Confirm the service and fee first. Keep your receipt.','വായിച്ചുറപ്പിച്ച് PDF അക്ഷയ കേന്ദ്രത്തിൽ കൊണ്ടുപോകുക. സേവനവും നിരക്കും ആദ്യം ചോദിക്കുക. സമർപ്പിച്ച ശേഷം രസീത് വാങ്ങുക.')+'</p><button class="phone" type="submit">'+t('Download draft PDF','കരട് PDF ഡൗൺലോഡ് ചെയ്യുക')+'</button><div role="status"></div><div class="actions"><a href="https://akshaya.kerala.gov.in/districts/10/malappuram" target="_blank" rel="noopener">'+t('Find an Akshaya centre','അക്ഷയ കേന്ദ്രം കണ്ടെത്തുക')+' ↗</a><a href="https://ksmart.lsgkerala.gov.in/" target="_blank" rel="noopener">K-SMART ↗</a></div></form>'
  const f=dialog.querySelector('form'),field=k=>f.elements.namedItem(k),message=f.querySelector('[role=status]')
  if(kind!=='complaint'){
   field('issue').placeholder=''
   f.querySelector('.ref + p').textContent=t('Review the draft and confirm the correct office and filing requirements.','കരട് പരിശോധിച്ച് ബന്ധപ്പെട്ട ഓഫീസും സമർപ്പിക്കേണ്ട രീതിയും ഉറപ്പാക്കുക.')
  }
  f.querySelector('.close').onclick=()=>dialog.close()
  field('place').value=selected?.area||b.dataset.place||''
  field('issue').value=b.dataset.issue||''
  field('action').value=b.dataset.request||t('Please inspect the location, take appropriate action and provide a written update.','സ്ഥലം പരിശോധിച്ച് ഉചിതമായ നടപടി സ്വീകരിക്കാനും വിവരം രേഖാമൂലം അറിയിക്കാനും അപേക്ഷിക്കുന്നു.')
  const reference=selected?[selected.area,selected.date,selected.evidence,t(selected.finding,selected.ml),selected.source].join(' · '):''
  if(reference)f.querySelector('.ref').textContent=t('Attached reference · ','അനുബന്ധ രേഖ · ')+reference
  f.onsubmit=async event=>{
   event.preventDefault()
   const data=['place','issue','action'].map(k=>field(k).value.trim())
   if(data.some(x=>!x)){message.textContent=t('Complete all three fields.','മൂന്ന് ഭാഗങ്ങളും പൂരിപ്പിക്കുക.');return}
   const submit=f.querySelector('[type=submit]');submit.disabled=true
   const blocks=[[t('To the Secretary, Kodur Grama Panchayat, Malappuram','സെക്രട്ടറി, കോഡൂർ ഗ്രാമപഞ്ചായത്ത്, മലപ്പുറം'),true,36],[t('Location','സ്ഥലം'),true],[data[0]],[title,true],[data[1]],[t('Requested action','ആവശ്യപ്പെടുന്ന നടപടി'),true],[data[2]]]
   if(reference)blocks.push([t('Public record for verification','പരിശോധനയ്ക്കുള്ള പൊതുരേഖ'),true],[reference,false,25])
   blocks.push([t('Name and contact','പേരും ബന്ധപ്പെടാനുള്ള വിവരവും')+'  ______________________________'],[t('Date and signature','തീയതിയും ഒപ്പും')+'  ______________________________'])
   try{
    const blob=await create(blocks,t)
    if(!dialog.open||!f.isConnected)return
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Kodur-'+kind+'-'+(ml?'ML':'EN')+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    message.textContent=t('Draft ready. Nothing has been submitted.','കരട് തയ്യാർ. പരാതി സമർപ്പിച്ചിട്ടില്ല.')
   }catch{message.textContent=t('Could not create PDF. Please retry.','PDF തയ്യാറാക്കാനായില്ല. വീണ്ടും ശ്രമിക്കുക.')}
   finally{submit.disabled=false}
  }
  dialog.showModal()
 })
 dialog.onclose=()=>{dialog.replaceChildren();selected=null}
}
