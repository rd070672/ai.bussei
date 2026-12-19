"""Six complete month-long intervals, inclusive start, exclusive end (UTC)."""
from datetime import datetime, date, timezone, timedelta
from calendar import monthrange
import json, time, re, sys
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlencode
import xml.etree.ElementTree as ET

def intervals(end):
    def offset(i):
        year,m=divmod(end.year*12+end.month-1-i,12)
        return date(year,m+1,min(end.day,monthrange(year,m+1)[1]))
    return [(offset(i),offset(i-1)) for i in range(6,0,-1)]

def fetch(start,end,offset):
    q=f'cat:cond-mat.* AND submittedDate:[{start:%Y%m%d}0000 TO {end-timedelta(days=1):%Y%m%d}2359]'
    url='https://export.arxiv.org/api/query?'+urlencode(dict(search_query=q,start=offset,max_results=1000,sortBy='submittedDate',sortOrder='descending'))
    for pause in (4,10,30,60):
        time.sleep(pause)
        try:
            req=Request(url,headers={'User-Agent':'Bussei.jp research dashboard (https://bussei.jp/contact)'})
            with urlopen(req,timeout=120) as response:
                xml=ET.fromstring(response.read())
            total=int(xml.findtext('{*}totalResults'))
            entries=xml.findall('{*}entry')
            if total<=0 or not entries or int(xml.findtext('{*}startIndex'))!=offset:
                raise ValueError((total,len(entries),offset))
            return total,entries
        except Exception as exc:
            print(start,offset,exc,flush=True)
    raise RuntimeError('arXiv API unavailable or incomplete')

def month(a,b):
    items={}
    count=None
    while count is None or len(items)<count:
        total,entries=fetch(a,b,len(items))
        if count is not None and count!=total:raise ValueError('arXiv total changed during collection')
        count=total
        for e in entries:
            get=lambda name:e.findtext('{*}'+name)
            pid=get('id').split('/')[-1]
            key=pid.split('v')[0]
            tags=list(dict.fromkeys(t.attrib['term'] for t in e.findall('{*}category')))
            published=get('published')[:10]
            primary=e.find('{*}primary_category').attrib['term']
            if not (re.fullmatch(r'\d{4}\.\d{4,5}v\d+',pid) and a<=date.fromisoformat(published)<b
                    and primary in tags and any(t.startswith('cond-mat.') for t in tags)):
                raise ValueError((pid,published,tags))
            if key in items:raise ValueError('duplicate '+key)
            items[key]=dict(id=pid,date=published,title=' '.join(get('title').split()),category=primary,tags=tags,summary=get('summary'))
        print(a,b,len(items),'/',count,flush=True)
    if len(items)!=count:raise ValueError('total mismatch')
    return list(items.values())

def collect(cache=None,end=None):
    end=end or datetime.now(timezone.utc).date()-timedelta(days=1)
    rows=[]
    for a,b in intervals(end):
        path=cache/f'{a}_{b}.json' if cache else None
        if path and path.exists():
            batch=json.loads(path.read_text(encoding='utf8'))
        else:
            batch=month(a,b)
            if path:path.write_text(json.dumps(batch),encoding='utf8')
        for r in batch:
            r['window']=a.isoformat()
            r['until']=(b-timedelta(days=1)).isoformat()
        rows.extend(batch)
    if len(rows)!=len(set(r['id'].split('v')[0] for r in rows)):raise ValueError('duplicate across months')
    rows.sort(key=lambda r:r['date'],reverse=True)
    corpus=[(r['title']+' ')*2+r.pop('summary') for r in rows]
    return rows,corpus

if __name__=='__main__':
    cache=Path(sys.argv[1])
    cache.mkdir(exist_ok=True)
    print('records',len(collect(cache)[0]))
