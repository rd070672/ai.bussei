"""arXiv API: counts only, one request at a time. Never replace with a partial snapshot."""
import time, json, sys
from datetime import date
from pathlib import Path
from urllib.parse import quote
from urllib.request import Request,urlopen
from xml.etree import ElementTree as ET

cache=Path(sys.argv[1])/'history'
cache.mkdir(exist_ok=True)
rows=[]
for year in range(2025,2015,-1):
    for topic in ['all','skyrmion','altermagnetism','amorphous','machine learning','spintronics','metallic glass']:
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
            rows.append(json.loads(path.read_text()))
    print(year,len(rows),rows[-1] if rows else '-',flush=True)
if len(rows)!=70:raise ValueError('incomplete counts')
Path('data/history.json').write_text(json.dumps(rows)+'\n')
