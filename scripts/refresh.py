"""Only allow listed public sources. Keep the previous version if checks fail."""
from datetime import datetime,timezone,timedelta
import hashlib,json,pathlib,re,urllib.request as url
from urllib.parse import urljoin,urlsplit
from concurrent.futures import ThreadPoolExecutor
import bs4,pymupdf
base=pathlib.Path(__file__).resolve().parents[1]/'docs/data'
def read(n):return json.loads((base/(n+'.json')).read_text())
def save(n,a):
 p=base/(n+'.json');tmp=p.with_suffix('.tmp');tmp.write_text(json.dumps(a,ensure_ascii=False,indent=1)+'\n');tmp.replace(p)
def digest(raw):return hashlib.sha256(raw).hexdigest()
def check(valid):
 if not valid:raise ValueError('Requires review')
OFFICERS={1:'Agriculture Officer',2:'Veterinary Surgeon',3:'Medical Officer · PHC/CHC',4:'Medical Officer · Homoeopathy',5:'Medical Officer · Ayurveda',6:'Fisheries Sub Inspector',7:'Village Extension Officer',8:'ICDS Supervisor',9:'Panchayat Secretary',12:'Assistant Engineer',21:'Headmaster',22:'Dairy Farm Instructor',23:'Assistant Secretary'}
FUNDS=['Development · general','Special Component Plan','Tribal Sub-Plan','Finance Commission','World Bank','Special grant','Central share','State share','Own revenue','Other gram panchayats','Block panchayat','District panchayat','Road maintenance','Non-road maintenance','Other']
def extract(raw):
 with pymupdf.open(stream=raw,filetype='pdf') as d:
  check(len(d)==24 and '2025-2026' in d[0].get_text())
  rows={}
  report_date=datetime.strptime(d[0].get_text().strip().splitlines()[-1].strip(),'%d/%m/%Y').date().isoformat()
  for p in list(d)[:-1]:
   w=p.get_text('words')
   for x,y,_,_,s,*_ in w:
    if x>=32 or not s.isdigit():continue
    def cell(lo,hi,h):
     vals=[t for X,Y,_,_,t,*_ in w if lo<X<hi and abs(Y-h)<3]
     check(len(vals)==1 and vals[0].isdigit());return int(vals[0])
    n=cell(36,51,y-4);out=cell(1108,1166,y);spent=cell(1108,1166,y+13)
    name=' '.join(p.get_text(clip=(54,y-7,216,y+21)).split())
    check(name and n not in rows and (0<=spent<=out or (out==0 and n in (377,378,379))))
    mode=[t for X,Y,_,_,t,*_ in w if 216<=X<236 and abs(Y-y)<6]
    check(mode in (['New'],['SO']))
    def amounts(h,total):
     parts=sorted((X,int(t)) for X,Y,_,_,t,*_ in w if 322<X<1166 and abs(Y-h)<3 and t.isdigit())
     check(len(parts)==16 and parts[-1][1]==total)
     values=[v for _,v in parts[:-1]]
     check(sum(values)<=total)
     return values+[total-sum(values)]
    a=amounts(y,out);b=amounts(y+13,spent)
    funds=[dict(name=k,outlay_INR=i,spent_INR=j) for k,i,j in zip(FUNDS+['Unreconciled in report'],a,b) if i or j]
    officer=OFFICERS[max(k for k in OFFICERS if k<=p.number+1)]
    rows[n]=[digest(name.encode()),int(s),p.number+1,out,spent,mode[0],officer,funds,report_date]
  check(len(rows)==295 and sorted(v[1] for v in rows.values())==list(range(1,296)))
  check([sum(v[i] for v in rows.values()) for i in [3,4]]==[int(s) for x,y,_,_,s,*_ in d[-1].get_text('words') if x>1108 and s.isdigit()])
  return rows
def update_projects(raw,st):
 records=read('projects');items=extract(raw);keys=read('titles')
 for r in records:
  h,s,p,a,b,mode,officer,funds,report_date=items[r['project']]
  check(h==keys[str(r['project'])] and r['serial']==s and r['page']==p)
  r.update(outlay_INR=a,spent_INR=b,difference_INR=a-b,plan_type=mode,officer=officer,funds=funds,report_date=report_date)
 check(len(items)==len(records));save('projects',records);st['plan_hash']=digest(raw)
def html(raw):return bs4.BeautifulSoup(raw.decode('utf-8'),'html.parser')
def roll(raw):
 w=read('wards');rows=html(raw).select('tr')[1:];check(len(rows)==len(w)==23)
 for r,x in zip(rows,w):
  n,code,name,m,f,o=[c.get_text(strip=True) for c in r.select('td')]
  m,f,o=map(int,(m,f,o));check(x['SEC']==code and x['WardNumber']==int(n) and min(m,f,o)>=0 and abs(m+f+o-x['electors'])<0.2*x['electors'])
  x.update(roll_m=m,roll_f=f,roll_other=o,electors=m+f+o)
 save('wards',w);return [[x['SEC'],x['electors']] for x in w]
STATIONS='https://www.sec.kerala.gov.in/public/ps/ps/6bf5f539-c1f4-4ae6-8a0a-a44529305447'
def station_rows(raw,stamp):
 wards={x['SEC']:x for x in read('wards')}
 rows=[];seen=set()
 for r in html(raw).select('tr')[1:]:
  _,code,name,num,site=[c.get_text(' ',strip=True) for c in r.select('td')]
  x=wards[code]
  check(name and site and re.fullmatch(r'\d{3}',num) and (code,num) not in seen)
  seen.add((code,num))
  rows.append(dict(ward=x['WardNumber'],name=name,ml=x['WardMal'],ward_code=code,station_code=num,station=site,source=STATIONS,checked=stamp[:10]))
 check({r['ward_code'] for r in rows}==set(wards))
 return rows

def fetch(u):
 with url.urlopen(url.Request(u,headers={'User-Agent':'OpenKodur/1.0 civic source monitor'}),timeout=30) as r:
  check(urlsplit(r.url).hostname==urlsplit(u).hostname);raw=r.read(15_000_001);check(100<len(raw)<15_000_001);return raw
TENDERS='https://tender.lsgkerala.gov.in/pages/displayTender.php?a=0&nameDist=10.0&namelbtype=5.0&namelocalbody=949&Start=1&Index=0'
def tender_docs(raw):
 docs=[]
 for tr in html(raw).select('tr'):
  cells=[' '.join(c.stripped_strings) for c in tr.select(':scope > td')]
  if len(cells)!=5 or ' '.join(cells[0].split())!='Kodur Grama Panchayat':continue
  link=tr.select_one('a[href*=fileopen]')
  if not link:continue
  u=urljoin(TENDERS,link['href'])
  if not re.fullmatch(r'https://tender\.lsgkerala\.gov\.in/pages/fileopen\.php\?id=(\d+)&lbid=949&filename=G\1_\d{4}\.pdf',u):continue
  docs.append(dict(name='Kodur tender · '+cells[2]+' · '+cells[3][:110],url=u,status='Tender notice · verify award and completion separately'))
 check(len(docs)>0)
 return docs

def record_documents(st,stamp):
 initial='history' not in st
 history=st.setdefault('history',[])
 def key(x):return (x['url'],x['name'],x.get('expires'))
 seen={key(x) for x in history}
 for doc in st['documents']:
  if key(doc) in seen:continue
  seen.add(key(doc))
  history.append(dict(doc,first=stamp,baseline=initial))
 history.sort(key=lambda x:x['first'],reverse=True)

def district_documents(raw,u,today):
 page=html(raw);check('Malappuram' in page.title.get_text());lst=[]
 tables=[t for t in page.select('table') if [h.get_text(' ',strip=True).lower() for h in t.select('th')][:4]==['title','description','start date','end date']]
 check(len(tables)==1 or (not tables and 'no notice matched this category' in page.get_text(' ',strip=True).lower()))
 for r in (tables[0].select('tr')[1:] if tables else []):
  cells=[x.get_text(' ',strip=True) for x in r.select('td')];check(len(cells)>=4)
  end=datetime.strptime(cells[3],'%d/%m/%Y').date();start=datetime.strptime(cells[2],'%d/%m/%Y').date()
  check(start<=end and cells[0])
  if start<=today<=end:lst.append(dict(name=cells[0][:180],url=u,status='Listed until '+end.isoformat(),starts=start.isoformat(),expires=end.isoformat()))
 return lst

def main():
 now=datetime.now(timezone(timedelta(hours=5,minutes=30)))
 stamp=now.isoformat(timespec='minutes')
 st=read('status');st['checked']=stamp
 gp='https://kodurpanchayat.lsgkerala.gov.in/en/report/'
 dist='https://malappuram.nic.in/en/notice_category/'
 sources={'Polling stations':STATIONS,'Kodur tenders':TENDERS,'Ward roll':'https://sec.kerala.gov.in/public/cnstncy/wd/6bf5f539-c1f4-4ae6-8a0a-a44529305447','Plan ledger':read('projects')[0]['source'].split('#')[0],'Annual plans':gp+'annual-plan','Budgets':gp+'budget-report','Audits':'https://ksad.kerala.gov.in/en/3726-2/','District notices':dist+'announcements/','District jobs':dist+'recruitment/','Benefits guide':'https://lsgd.kerala.gov.in/wp-content/uploads/2025/04/Services-1.pdf','District benefits':'https://malappuram.nic.in/en/social-justice-department/'}
 import services
 sources['Annual financial statements']=gp+'annual-financial-statement'
 profiles=read('services')
 monitored={'Profile '+x['id']:i for i,x in enumerate(profiles) if 'school_code' in x or 'parent' in x}
 sources.update({k:profiles[i]['source'] for k,i in monitored.items()})
 def task(pair):
  k,u=pair;v=st['checks'].get(k,{});v.update(url=u,attempt=stamp)
  try:
   try:raw=fetch(u)
   except OSError:
    if k not in ('Ward roll','Polling stations'):raise
    u=u.replace('https://sec.','https://www.sec.') if k=='Ward roll' else u.replace('https://www.sec.','https://sec.')
    raw=fetch(u)
    v['url']=u
   data=raw;docs=[]
   if k in monitored:
    i=monitored[k]
    x=services.parse(profiles[i],' '.join(html(raw).stripped_strings),stamp)
    data=json.dumps({a:b for a,b in x.items() if a!='checked'},sort_keys=True).encode()
    if v.get('hash') and v['hash']!=digest(data):
     docs=[dict(name=x['name']+' • '+stamp,url=u,status='Updated profile')]
    profiles[i]=x
   elif k=='Ward roll':data=str(roll(raw)).encode()
   elif k=='Polling stations':
    rows=station_rows(raw,stamp)
    for row in rows:row['source']=u
    data=json.dumps([(x['ward_code'],x['station_code'],x['station']) for x in rows]).encode()
    save('polling_stations',rows)
   elif k=='Kodur tenders':
    docs=tender_docs(raw);data=json.dumps(docs,sort_keys=True).encode()
   elif k=='Plan ledger':update_projects(raw,st)
   elif k in ['District notices','District jobs']:
    docs=district_documents(raw,u,now.date());data=str(docs).encode()
   elif k in ['Annual plans','Budgets','Audits','Annual financial statements']:
    links=set()
    for a in html(raw).select('a[href]'):
     l=urljoin(u,a['href']).replace('http://ksad.','https://ksad.')
     if urlsplit(l).hostname not in ['cdn.web.lsgkerala.gov.in','ksad.kerala.gov.in'] or '.pdf' not in l.lower():continue
     if k=='Audits' and 'kodur' not in l.lower():continue
     links.add(l)
    check(links);data=str(sorted(links)).encode()
    docs=[dict(name=k+' • '+l.split('/')[-1],url=l,status='Source document · verify dates') for l in sorted(links,reverse=True)]
   elif k=='District benefits':
    s=' '.join(html(raw).stripped_strings);check('VIDYAKIRANAM' in s);data=s[s.index('VIDYAKIRANAM'):].split('Useful Links')[0].encode()
   elif k=='Benefits guide':check(raw.startswith(b'%PDF'))
   h=digest(data)
   if v.get('hash')!=h:
    if v.get('hash') and 'benefit' in k.lower():v['review']=True
    v['changed']=stamp
   v.update(hash=h,checked=stamp,documents=docs);v.pop('error',None)
  except Exception as e:
   v['error']='Check failed • '+type(e).__name__;print(k,v['error'])
  return k,v
 with ThreadPoolExecutor(4) as pool:st['checks']=dict(pool.map(task,sources.items()))
 if 'error' not in st['checks']['Polling stations']:
  wards=read('wards');sites=read('polling_stations')
  for w in wards:w['stations']=' / '.join(x['station'] for x in sites if x['ward_code']==w['SEC'])
  save('wards',wards)
 import sulekha
 sulekha.refresh(base,st,stamp,read)
 st['documents']=[x for v in st['checks'].values() for x in v.get('documents',[]) if x.get('expires','9999')>=now.date().isoformat()]
 record_documents(st,stamp)
 save('services',profiles)
 save('status',st);print('Successful checks',sum('error' not in v for v in st['checks'].values()))
if __name__=='__main__':main()
