"""Campi et al., Materials Cloud 2022.84, CC BY 4.0. Preserve distinct monolayer structures."""
from pathlib import Path
import sys, json, hashlib, re
from urllib.request import urlopen

url='https://archive.materialscloud.org/records/17gf6-84915/files/structure_2d.json'
raw=Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else urlopen(url,timeout=90).read()
if hashlib.md5(raw).hexdigest()!='bd474a8e2acdff71d162dd2303dfe288':
    raise ValueError('Unexpected MC2D version')
def binding(r,key):
    val=(r.get('binding_energy_per_substructure_per_unit_area_'+key) or {}).get('value')
    return None if val is None else round(val*1000,10)
rows=[]
extracted=[]
for index,r in enumerate(json.loads(raw),1):
    uid=r.get('optimized_2D_structure_uuid')
    if not uid:
        extracted.append([index,r['as_extracted_2D_structure_uuid'],r.get('formula'),
                          r.get('initial_3D_formula') or r.get('initial_3D_bulk_formula'),
                          r.get('initial_3D_source_db'),r.get('initial_3D_db_id'),
                          r.get('initial_3D_spg'),binding(r,'df2'),binding(r,'rvv10')])
        continue
    assert r.get('formula')
    m=re.fullmatch(r'(.+?)\s*\((\d+)\)',r['space_group'])
    symbol,num=(m[1],int(m[2])) if m else (r['space_group'],None)
    rows.append([uid,r['formula'],num,symbol,binding(r,'rvv10'),binding(r,'df2'),
                 (r.get('band_gap') or {}).get('value'),r['number_of_species'],r['number_of_atoms']])
assert len(rows)==len(set(r[0] for r in rows))==2742
for col in [4,5,6]:
    vals=[r[col] for r in rows if r[col]!=None]
    print(col,len(vals),min(vals),max(vals))
out=Path(__file__).resolve().parents[1]/'.vitepress/theme/mc2d.json'
out.write_text(json.dumps(rows,separators=(',',':'))+'\n',encoding='utf8',newline='\n')

assert len(extracted)==len({r[1] for r in extracted})==336
out.with_name('mc2d-extracted.json').write_text(json.dumps(extracted,separators=(',',':'))+'\n',encoding='utf8',newline='\n')
