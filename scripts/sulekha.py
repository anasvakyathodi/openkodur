"""Read the public Sulekha report using the same year, district and GP form as the website."""
import http.cookiejar as jar, urllib.request as http, urllib.parse, re, csv, json, io, time
from bs4 import BeautifulSoup

URL='https://plan.lsgkerala.gov.in/formulation/Public.aspx'

def require(ok):
    if not ok: raise ValueError('Unexpected report structure or project identity')

def fetch(year):
    client=http.build_opener(http.HTTPCookieProcessor(jar.CookieJar()))
    def page(data=None):
        with client.open(URL,urllib.parse.urlencode(data).encode() if data else None,timeout=35) as r:
            require(r.url==URL)
            return BeautifulSoup(r.read().decode(),'html.parser')
    def fields(s):
        return {x['name']:x.get('value','') for x in s.select('input[type=hidden][name]')}
    s=page()
    def value(name,label):
        return next(x['value'] for x in s.select('#'+name+' option') if x.text.strip()==label)
    form=dict(drpYear=value('drpYear',year),drpType=value('drpType','Grama Panchayat'))
    s=page({**fields(s),**form})
    def click(link):
        target,arg=re.search(r"__doPostBack\('([^']*)','([^']*)'\)",link).groups()
        return page(dict(fields(s),**form,__EVENTTARGET=target,__EVENTARGUMENT=arg))
    for name in ['Malappuram','Kodur Grama Panchayat']:
        row=next(r for r in s.select('tr') if not r.find('tr') and name in [' '.join(c.text.split()) for c in r.select('td')])
        cells=[' '.join(c.text.split()) for c in row.select('td')]
        s=click(row.select_one('a[href*=PostBack]')['href'])
    count=int(cells[2])
    require(0<count<1000)
    records={}
    for n in range(1,(count+19)//20+1):
        if n>1:
            time.sleep(.35)
            s=click(next(x['href'] for x in s.select('#gvProjects a[href]') if "'Page$%s'"%n in x['href']))
        require(s.select_one('#drpYear option[selected]').text.strip()==year)
        for row in s.select('#gvProjects tr'):
            if row.find('tr') or len(row.select('td'))!=5: continue
            i,title,a,b,_=[' '.join(c.text.split()) for c in row.select('td')]
            require(int(i) not in records and title and min(int(a),int(b))>=0)
            records[int(i)]=[title,int(a),int(b),n]
    require(len(records)==count and abs(sum(v[1] for v in records.values())-float(cells[-2])*100000)<=501)
    return records

def normalize(year,records):
    return [dict(year=year,project=i,title=v[0],outlay_INR=v[1],spent_INR=v[2],page=v[3],source=URL) for i,v in records.items()]

def publish(base,ledger,review):
    new={x['project']:x for x in ledger if x['year']=='2026-2027'}
    for r in review:
        r['matches']=[new[x['project']] for x in r['matches']]
    buf=io.StringIO()
    writer=csv.writer(buf,lineterminator='\n')
    writer.writerow(['2025-26 ID','Label','Original title','Outlay INR','Spent INR','PDF','Sulekha page 2025-26','Comparison (carryover unconfirmed)','2026-27 IDs','Titles','Outlays INR','Spent INR','Pages','Sulekha','Reason','Evidence','Links'])
    for r in review:
        writer.writerow([r[k] for k in ['project','short_label','title','outlay_INR','spent_INR','source','old_page','comparison']]+[' | '.join(str(m[k]) for m in r['matches']) for k in ['project','title','outlay_INR','spent_INR','page']]+[URL,r['reason'],r['note'],' | '.join(r['links'])])
    for name,data in [('sulekha.json',json.dumps(ledger,ensure_ascii=False,indent=1)),('followup.json',json.dumps(review,ensure_ascii=False,indent=1)),('followup.csv','\ufeff'+buf.getvalue())]:
        (base/name).write_text(data)

def refresh(base,st,stamp,read):
    v=st['checks'].setdefault('Sulekha 2026–27',{})
    v.update(url=URL,attempt=stamp)
    try:
        ledger=read('sulekha')
        latest=fetch('2026-2027')
        for x in ledger:
            if x['year']=='2026-2027':require(x['project'] in latest and latest[x['project']][0]==x['title'])
        updated=[x for x in ledger if x['year']=='2025-2026']+normalize('2026-2027',latest)
        if updated!=ledger:
            if len(updated)!=len(ledger):v['review']=True
            publish(base,updated,read('followup'))
            v['changed']=stamp
        v.update(checked=stamp,documents=[])
        v.pop('error',None)
    except Exception as e:
        v['error']='Previous data retained · '+type(e).__name__
        print('Sulekha',v['error'])
