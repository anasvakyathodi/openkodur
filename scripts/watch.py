"""Public notice indexes. Discovery dates never establish an application window."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from hashlib import sha256
from urllib.parse import urljoin, urlsplit
import re
from refresh import fetch, html, check, read, save

# Only configured HTML sections are read. No linked PDF is executed or fetched.
SOURCES = {
    'Kodur': ('https://kodurpanchayat.lsgkerala.gov.in/ml', 'ഗ്രാമ പഞ്ചായത്ത്', 'a[href*="/paragraph/"],a[href*="/notice/"],a[href*="/news/"],a[href*="/announcement/"]', 'local'),
    'Kerala Agriculture': ('https://keralaagriculture.gov.in/', 'Karshika Keralam', 'marquee a[href]', 'farming'),
    'e-Grantz': ('https://egrantz.kerala.gov.in/', 'e-grantz', 'a[href*="egrantz_uploads/"]', 'study'),
    'National Scholarships': ('https://scholarships.gov.in/', 'National Scholarship', '#table_scroll p', 'study'),
    'LIFE Mission': ('https://lifemission.kerala.gov.in/', 'ലൈഫ്', 'a[href^="/ml/article/"]', 'housing'),
    'Kudumbashree Finance': ('https://www.kudumbashree.org/pages/5', 'Micro Finance', 'a[href*="storage/"]', 'finance'),
    'District events': ('https://malappuram.nic.in/en/events/', 'Events', 'a[href*="/en/event/"]', 'local'),
    'Kudumbashree': ('https://www.kudumbashree.org/careers', 'Kudumbashree', '.ce_event_des_wrap', 'work'),
    'State Health Agency': ('https://sha.kerala.gov.in/', 'State Health Agency', 'a[href*="?p="]', 'health'),
}
def extract(key, raw):
    url, title, selector, topic = SOURCES[key]
    page = html(raw)
    check(page.title and title.lower() in page.title.get_text().lower())
    items = {}
    for node in page.select(selector):
        text = ' '.join(node.stripped_strings)
        text = re.sub(r'\s+', ' ', text).strip(' #')
        if len(text) < 6:
            continue
        target = urljoin(url, node.get('href') or url)
        if urlsplit(target).netloc != urlsplit(url).netloc or not target.startswith('https://'):
            target = url
        uid = sha256((key+'|'+text+'|'+target).encode()).hexdigest()[:24]
        item = dict(id=uid, name=text[:220], url=target.replace(' ', '%20'), topic=topic)
        if key == 'National Scholarships':
            # Never substitute institute or district verification dates.
            match = re.search(r'(?:last date to submit applications by student|closing date[s]? for student application[s]?) is (\d\d-\d\d-\d{4})\b', text, re.I)
            if match:
                item['student_deadline'] = datetime.strptime(match[1], '%d-%m-%Y').date().isoformat()
        items[uid] = item
    if key == 'District events' and not items and 'There is no Event' in page.get_text(' ', strip=True):
        return []
    check(items)
    return list(items.values())[:24]

def update(old, items, stamp):
    seen = dict(old.get('seen', {}))
    for item in items:
        if item['id'] not in seen:
            seen[item['id']] = stamp if old.get('checked') else None
        item['first_seen'] = seen[item['id']]
    return dict(checked=stamp, items=items, seen=seen)

def refresh(status, stamp):
    previous = status.get('watch', {})
    def task(key):
        url, _, _, topic = SOURCES[key]
        old = previous.get(key, {})
        try:
            result = update(old, extract(key, fetch(url)), stamp)
        except Exception as error:
            result = dict(old, error=type(error).__name__)
            print(key, result['error'])
        return key, dict(result, url=url, topic=topic, attempted=stamp)
    with ThreadPoolExecutor(4) as pool:
        status['watch'] = dict(pool.map(task, SOURCES))

if __name__ == '__main__':
    status = read('status')
    refresh(status, datetime.now(timezone(timedelta(hours=5, minutes=30))).isoformat(timespec='minutes'))
    save('status', status)
