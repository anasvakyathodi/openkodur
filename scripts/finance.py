"""Rebuild reviewed Kodur PDFs with PyMuPDF. Pass the directory containing budget.pdf, fin0 and fin3."""
import json,sys,re,hashlib,pymupdf
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'docs/data'
folder=Path(sys.argv[1])
sources={'budget.pdf': ('https://cdn.web.lsgkerala.gov.in/G100605/public-files/2026-05/BUDGET%2026%20-%2027_compressed.pdf', '176048ca0a0d078732c88d77cf4a5ea5cfdb7e8d1b0bd14b39fe98cc0317632e'), 'fin0': ('https://cdn.web.lsgkerala.gov.in/G100605/public-files/2026-05/Income_Expenditure_2025-26_board24-06-25-0.5089217526172437.pdf', 'f92491e9c605a02b79dd342ea6aa95716a6ed5a10cd73fae188e8f6959ce42fa'), 'fin3': ('https://cdn.web.lsgkerala.gov.in/G100605/public-files/2026-05/Balance_sheet_2024-25_apporved_on_24-06-25-0.33801096429720623%20%281%29_0.pdf', '7b6985020cbc32dd69c8e0466eb52d4469a5de8eaeb35ad908cc95a6493fc35e')}
def pdf(file):
    url,digest=sources[file]
    raw=(folder/file).read_bytes()
    if hashlib.sha256(raw).hexdigest()!=digest:raise ValueError("Source changed, review "+url)
    return pymupdf.open(stream=raw,filetype='pdf')
def write(kind,rows):
    (root/(kind+'.json')).write_text(json.dumps(rows,ensure_ascii=False,indent=1)+'\n')
checked='2027-01-01'
b=pdf('budget.pdf')
url=sources['budget.pdf'][0]+'#page='
budget=[dict(name='Budget summary',ml='ബജറ്റ് സംഗ്രഹം',year='2026-2027',opening_INR=54915718,receipts_INR=249007500,plan_INR=156984800,non_plan_INR=128987500,expenditure_INR=285972300,closing_INR=17950918,source=url+'24',sources=[url+'32'],checked=checked)]
for page in range(25,33):
    s=' '.join(b[page-1].get_text().split()).replace('above 50 ', 'above~50 ')
    for serial,code,name,old,new in re.findall(r'\b([1-9]\d{0,2}) (\d{7}) (.*?) (\d+) (\d+)\b',s):
        n=int(serial)
        assert n==len(budget)
        section='revenue receipts' if n<=29 else 'capital receipts' if n<=56 else 'revenue expenditure' if n<=190 else 'capital expenditure'
        budget.append(dict(serial=n,section=section,account_code=code,name=name.replace('~',' '),budget_2025_26_INR=int(old),budget_2026_27_INR=int(new),source=url+str(page),sources=[url+'24'],checked=checked))
assert len(budget)==234
write('budget',budget)
accounts=[]
for file,statement in [('fin0','Income and expenditure'),('fin3','Balance sheet')]:
    d=pdf(file)
    s=' '.join(d[0].get_text().split()).replace('above 50 ', 'above~50 ')
    assert '31-03-2025' in s
    for code,name,schedule,value in re.findall(r'(\d{9}) (.*?) ([IB]-?\d+(?:-?\([A-Za-z]\))?) (-?[\d,]+)\.00',s):
        if code=='190000000' and any(x['account_code']==code for x in accounts):continue
        accounts.append(dict(year='2024-2025',statement=statement,account_code=code,name=name.replace('~',' '),schedule=schedule,amount_INR=int(value.replace(',','')),source=sources[file][0]+'#page=1',checked=checked))
write('accounts',accounts)
