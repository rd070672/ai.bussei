"""arXiv API: counts only, one request at a time. Never replace with a partial snapshot."""
import time, json, sys
from datetime import date
from pathlib import Path
from urllib.parse import quote
from urllib.request import Request,urlopen
from xml.etree import ElementTree as ET

cache=Path(sys.argv[1])/'history'
cache.mkdir(exist_ok=True)
terms=Path(__file__).resolve().parents[1]/'.vitepress/theme/trend-terms.json'
topics=['all',*(term for term,label in json.loads(terms.read_text(encoding='utf8')))]
rows=[]
for year in range(2025,2015,-1):
    for topic in topics:
        q='cat:cond-mat.* AND submittedDate:[%d01010000 TO %d12312359]'%(year,year)
        if topic!='all':q+=' AND ti:"'+topic+'"'
        path=cache/(str(year)+'-'+topic+'.json')
        if not path.exists():
            url='https://export.arxiv.org/api/query?search_query='+quote(q,safe='')+'&start=0&max_results=1'
            for delay in (4,16,45):
                time.sleep(delay)
                try:
                    xml=ET.fromstring(urlopen(Request(url,headers={'User-Agent':'Bussei.jp research dashboard (https://bussei.jp/contact)'}),timeout=40).read())
                    if 'error' in (xml.findtext('{*}entry/{*}id') or ''):raise ValueError(q)
                    count=int(xml.findtext('{*}totalResults'))
                    if topic=='all' and count<5000:raise ValueError('unexpected total')
                    path.write_text(json.dumps([year,topic,count,str(date.today())]))
                    break
                except Exception as e:print(year,topic,str(e)[:100],flush=True)
        if path.exists():
            row=json.loads(path.read_text())
            if row[:2]!=[year,topic] or not isinstance(row[2],int) or row[2]<0:
                raise ValueError(f'invalid cached count: {path}')
            date.fromisoformat(row[3])
            if topic=='all':
                total=row[2]
                if total<5000:raise ValueError('unexpected total')
            elif row[2]>total:
                raise ValueError(f'count exceeds annual total: {path}')
            rows.append(row)
        elif topic=='all':
            raise ValueError(f'missing denominator for {year}')
    print(year,len(rows),rows[-1] if rows else '-',flush=True)
if len(rows)!=10*len(topics):raise ValueError('incomplete counts')
output=Path('data/history.json')
snapshot=output.with_suffix('.json.tmp')
snapshot.write_text(json.dumps(rows)+'\n')
snapshot.replace(output)
