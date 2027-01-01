"""Update a fixed set of public facilities and package milestones after identity checks."""
import re
from datetime import datetime
from urllib.parse import urlsplit

def parse(row, text, stamp):
    x=dict(row)
    def require(condition):
        if not condition: raise ValueError('Unexpected public profile')
    if 'school_code' in x:
        require(urlsplit(x['source']).hostname=='sametham.kite.kerala.gov.in')
        require('School Code : '+x['school_code'] in text and 'UDISE Code : '+x['udise'] in text and 'Corporation Kodur (P)' in text)
        fields={}
        for label in x['reported_facilities']:
            value=re.search(r'\b'+re.escape(label)+r' : (\S+)',text)[1]
            require(value in ('Yes','No') if not label.startswith('Total') else value.isdigit())
            fields[label]=value
        c,sc=fields['Total Class Room'],fields['Total Smart Class Room']
        require(0<=int(sc)<=int(c)<1000)
        x.update(reported_facilities=fields,info=f'KITE lists {c} classrooms, {sc} smart. Confirm facilities with school.',info_ml=f'കൈറ്റ് പട്ടികയിൽ {c} ക്ലാസ് മുറികൾ, {sc} സ്മാർട്ട്. സൗകര്യങ്ങൾ സ്കൂളിൽ ഉറപ്പാക്കുക.')
    else:
        require(urlsplit(x['source']).hostname=='pask.kwa.kerala.gov.in')
        require('Project Code '+x['id']+' Type Package' in text and 'Kodur' in text)
        match=re.search(r'Date: (\d{2}/\d{2}/\d{4}) ([^|]{1,60})\| (\d+)% Completed',text)
        require(match and match[2].strip()=='Work in progress')
        date=datetime.strptime(match[1],'%d/%m/%Y').date().isoformat()
        pct=int(match[3])
        require(x['reported']<=date<=stamp[:10] and 0<=pct<=100)
        x.update(reported=date,progress_percent=pct,info=f'{date} · {pct}% progress reported for this package only.',info_ml=f'{date} · ഈ ഭാഗത്ത് {pct}% പുരോഗതി രേഖപ്പെടുത്തി.')
    x['checked']=stamp[:10]
    return x
