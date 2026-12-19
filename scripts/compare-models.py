"""Rebuild the two cited, version-pinned comparison tables. Run from ai-bussei."""
import html,json,re,sys
from pathlib import Path
from urllib.request import urlopen
from hashlib import sha1

rev='1f25494788859291a5e6b071c9a2e1aa8b3607cf'
paper='https://arxiv.org/html/2512.04562v1'
repo='janosh/matbench-discovery'
models='chgnet-0.3.0 m3gnet mace-mp-0 mace-mpa-0 sevennet-0 sevennet-l3i5 mattersim-v1-5m orb-v2 orb-v3 esen-30m-mp esen-30m-oam allegro-mp-l-0.1 allegro-oam-l-0.1 nequip-mp-l-0.1 nequip-oam-l-0.1 eqv2-m-omat-salex-mp'.split()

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
    def field(name):
        return re.search('^'+name+r': (.+)$',s,re.M)[1].split(' #')[0].strip()
    text=s.split('    unique_prototypes:\n')[1].split('\n    geo_opt:')[0]
    def metric(name):
        return float(re.search('^      '+name+r': ([0-9.]+)',text,re.M)[1])
    tp,tn,fp,fn=[int(metric(k)) for k in ['TP','TN','FP','FN']]
    assert abs(metric('F1')-2*tp/(2*tp+fp+fn))<.001
    return dict(name=field('model_name'),training=field('training_sets').strip('[]'),params=int(field('model_params')),
        f1=metric('F1'),precision=metric('Precision'),recall=metric('Recall'),mae=round(1000*metric('MAE'),4),
        n=tp+tn+fp+fn,missing=int(metric('missing_preds')),article=field('paper'),source=f'https://github.com/{repo}/blob/{rev}/{path}')
def generators():
    part=get('lemat',paper).decode().split('<figure id="S4.T1"')[1].split('</figure>')[0]
    table=[html.unescape(x.strip()) for x in re.sub('<[^>]+>','',part).splitlines() if x.strip()]
    start=table.index('MatterGen')
    assert table[start-1].startswith('MSUN') and table[start+132]=='Alexandria'
    for i in range(12):
        name,v,u,n,_,_,_,stable,sun,meta,msun=table[start+i*11:start+i*11+11]
        pct,count=re.fullmatch(r'([\d.]+) \((\d+)\)',sun).groups()
        size=1000 if name.lower()=="crystalformer" else 2500
        assert abs(100*int(count)/size-float(pct))<.051
        yield dict(name=name,n=size,training='MP-20',relaxed=i<4,valid=float(v),unique=float(u),novel=float(n),stable=float(stable),
                   sun=float(pct),count=int(count),metastable=float(meta),msun=float(msun),source=paper+'#S4.T1')
results=dict(rev=rev,mlip=[mlip(k) for k in models],generation=list(generators()))
for k in ('mlip','generation'):
    print(k,[(r['name'],r.get('f1',r.get('msun')),r.get('n',r.get('count'))) for r in results[k]])
Path('.vitepress/theme/comparisons.json').write_text(json.dumps(results,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
