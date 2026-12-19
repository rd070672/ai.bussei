from common import read,Path,json
comparison,visual,bayes=map(read,['comparison','visual','bayes'])
keys=[r['key'] for r in comparison]+['glass','xanes','mn']
assert len(set(keys))==17
for r in comparison:
    assert len(r['scores'])==6 and r['scores'][0]['mae']==min(s['mae'] for s in r['scores'])
for b in bayes:
    for s in b['results']:
        assert all((j-i)*b['direction']>=-1e-8 for i,j in zip(s['mean'],s['mean'][1:]))
        assert all(0<=n<=100 for n in s['hits']+s['top'])
for s in visual['glass']['systems']:
    assert sum(p[6] for p in s['points'])==s['n']
    assert all(0<=p[3]<=1 and 0<=p[4]<=1 for p in s['points'])
out=dict(comparison=comparison,bayes=bayes,**visual,hashes={k:read(k)['hash'] for k in keys})
dest=Path('.vitepress/theme/pilot-results.json')
dest.write_text(json.dumps(out,ensure_ascii=False,allow_nan=False,separators=(',',':'))+'\n',encoding='utf8')
print(dest,dest.stat().st_size)
