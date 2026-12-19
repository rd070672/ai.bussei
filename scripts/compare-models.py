"""Rebuild pinned Matbench and live LeMat tables. Review the snapshot before publishing."""
import html,json,re,sys,uuid
from pathlib import Path
from urllib.request import Request,urlopen
from hashlib import sha1

rev='1f25494788859291a5e6b071c9a2e1aa8b3607cf'
space='https://lematerial-lemat-genbench.hf.space/'
leaderboard='https://huggingface.co/spaces/LeMaterial/LeMat-GenBench'
repo='janosh/matbench-discovery'

def get(local,url):
    if len(sys.argv)>1:
        return (Path(sys.argv[1])/local).read_bytes()
    return urlopen(url,timeout=60).read()

index=json.loads(get('tree',f'https://api.github.com/repos/{repo}/git/trees/{rev}?recursive=1'))
assert index['sha']==rev
def mlip(key):
    f,=[f for f in index['tree'] if f['path'].endswith('/'+key+'.yml')]
    path=f['path']
    raw=get(key+'.yml',f'https://raw.githubusercontent.com/{repo}/{rev}/{path}')
    assert sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==f['sha']
    s=raw.decode()
    if not re.search('^train_task: S2EF(S|SM)?$',s,re.M) or not re.search('^lifecycle: (active|superseded)$',s,re.M):
        return None
    def field(name):
        return re.search('^'+name+r':(.*)$',s,re.M)[1].split(' #')[0].strip()
    text=s.split('    unique_prototypes:\n')[1].split('\n    geo_opt:')[0]
    def metric(name):
        return float(re.search('^      '+name+r': ([0-9.]+)',text,re.M)[1])
    tp,tn,fp,fn=[int(metric(k)) for k in ['TP','TN','FP','FN']]
    assert abs(metric('F1')-2*tp/(2*tp+fp+fn))<.001
    training=field('training_sets').strip('[]').replace("'",'')
    if not training:
        training=', '.join(re.findall(r'^- (.+)$',re.search(r'^training_sets:\n((?:- .*\n)+)',s,re.M)[1],re.M))
    assert training and tp+tn+fp+fn==215488,key
    return dict(name=field('model_name'),training=training,params=int(field('model_params')),
        f1=metric('F1'),precision=metric('Precision'),recall=metric('Recall'),mae=round(1000*metric('MAE'),4),
        n=tp+tn+fp+fn,missing=int(metric('missing_preds')),article=field('paper') if field('paper').startswith('https://') else '',source=f'https://github.com/{repo}/blob/{rev}/{path}')
def leaderboard_table():
    # Public Gradio controls: absolute counts, all metric groups, full view, all training sets.
    if len(sys.argv)>1:
        return json.loads((Path(sys.argv[1])/'full').read_bytes())['output']['data'][0]
    api=space+'gradio_api/'
    parameters=json.load(urlopen(api+'info',timeout=60))['named_endpoints']['/update_leaderboard']['parameters']
    args=[p['parameter_default'] for p in parameters]
    assert len(args)==6 and args[-1]=='MP-20'
    args[0]=args[2]=False
    args[-1]='All'
    args.insert(3,None)  # Gradio session state
    session=uuid.uuid4().hex
    payload=json.dumps(dict(data=args,fn_index=0,session_hash=session,trigger_id=8)).encode()
    with urlopen(Request(api+'queue/join',data=payload,headers={'Content-Type':'application/json'}),timeout=60) as response:
        event=json.load(response)['event_id']
    with urlopen(api+'queue/data?session_hash='+session,timeout=60) as response:
        for line in response:
            if line.startswith(b'data: {'):
                msg=json.loads(line[6:])
                if msg.get('event_id')==event and msg['msg']=='process_completed':
                    return msg['output']['data'][0]
    raise ValueError('LeMat-GenBench did not return a table')

def generators():
    table=leaderboard_table()
    for row in table['data']:
        r=dict(zip(table['headers'],row,strict=True))
        name=html.unescape(re.sub('<[^>]+>','',r['Model'])).translate(str.maketrans('','','📄⚡✅★◆')).strip()
        if name in ('RandomEnum','IonSub','MP-Exp','Alexandria','AFLOW','OQMD'):continue
        article=re.search(r'href="(https://[^"]+)"[^>]*>📄',r['Model'])
        n=r['Total Structures']
        columns=['Valid','Unique','Novel','Stable','Metastable','SUN','MSUN']
        assert n>0 and r['Training Set'] and all(0<=r[k]<=n for k in columns),name
        yield dict(name=name,n=n,training=r['Training Set'],relaxed='⚡' in r['Model'],
                   **{k.lower():round(100*r[k]/n,4) for k in columns},
                   count=r['SUN'],msunCount=r['MSUN'],combined=round(100*(r['SUN']+r['MSUN'])/n,4),
                   article=article[1] if article else '',source=leaderboard)
models=[Path(f['path']).stem for f in index['tree'] if '/models/' in f['path'] and f['path'].endswith('.yml')]
results=dict(rev=rev,mlip=list(filter(None,map(mlip,models))),generation=list(generators()))
for key in ('mlip','generation'):
    rows=results[key]
    assert len(rows)==len({(r['name'],r['training']) for r in rows})
    print(key,len(rows))
Path('.vitepress/theme/comparisons.json').write_text(json.dumps(results,indent=2,ensure_ascii=False)+'\n',encoding='utf8',newline='\n')
