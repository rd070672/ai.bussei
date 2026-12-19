"""Build the public scalar catalog. Use a cache outside the repository."""
import csv, gzip, hashlib, json, math, re, sys, zipfile
from collections import Counter, defaultdict
from fractions import Fraction
from functools import lru_cache
from pathlib import Path
from urllib.request import urlopen
from statistics import median
import openpyxl
from matminer.featurizers.composition import ElementProperty
from pymatgen.core import Composition, Element
from prepare_mp import prepare

cache = Path(sys.argv[1])
cache.mkdir(exist_ok=True)
out = Path('data/lab')
manifest = json.loads(Path('scripts/property-files.json').read_text())
for name, (url, sha) in manifest.items():
    file = cache/name
    if not file.exists():
        with urlopen(url, timeout=240) as resp:
            file.write_bytes(resp.read())
    assert hashlib.sha256(file.read_bytes()).hexdigest() == sha, name

def export(name, data):
    raw=json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(',',':')).encode()
    (out/f'prop-{name}.json.gz').write_bytes(gzip.compress(raw,compresslevel=5,mtime=0))
    print(name,len(data),len(raw),flush=True)

# Element-level lookup for weighted Magpie statistics in the browser.
ep = ElementProperty.from_preset('magpie',impute_nan=True)
elements = {str(el):[float(x) for x in ep.featurize(Composition(str(el)))[::6]] for el in Element}
export('elements',dict(elements=elements,names=ep.features))
Path('src/public/smidt-license.txt').write_bytes((cache/'ferro-license').read_bytes())
Path('src/public/matbench-license.txt').write_bytes((cache/'matlic').read_bytes())
def read(name):
    return json.loads(gzip.decompress((cache/name).read_bytes()))['data']

def csvrows(name):
    with (cache/name).open(encoding='utf-8-sig',newline='') as stream:
        yield from csv.DictReader(stream)

@lru_cache(maxsize=None)
def composition(f):
    s=f.replace(' ','').translate(str.maketrans('₀₁₂₃₄₅₆₇₈₉','0123456789'))
    s=s.replace('[','(').replace(']',')')
    def plain(text):
        vals=Counter()
        parts=re.findall(r'([A-Z][a-z]?)(\d*\.?\d*)',text)
        if not parts or ''.join(x+y for x,y in parts)!=text:raise ValueError()
        for el,n in parts:
            if el not in elements:raise ValueError()
            vals[el]+=Fraction(n or '1')
        return vals
    def expand(m):
        return ''.join(k+str(float(v*Fraction(m[2] or '1'))) for k,v in plain(m[1]).items())
    try:
        while '(' in s:
            new=re.sub(r'\(([^()]+)\)(\d*\.?\d*)',expand,s)
            if new==s:raise ValueError()
            s=new
        a={x:n for x,n in plain(s).items() if n>0}
        if not a:return ''
        mul=math.lcm(*(v.denominator for v in a.values()))
        divisor=math.gcd(*(int(v*mul) for v in a.values()))
        return ''.join(k+(str(n) if n!=1 else '') for k in sorted(a) if (n:=int(a[k]*mul)//divisor))
    except (ValueError,ZeroDivisionError):return ''

rows=defaultdict(list)
seen=set()
skip=Counter()
def add(key,f,y,s,id_,structure='',cond='',ext=None,identity=None):
    c=composition(f)
    try:v=float(y)
    except (ValueError,TypeError):v=math.nan
    if not c or not math.isfinite(v):
        skip[s]+=1
        return
    # A different source or structure is a distinct observation. Only collapse
    # exact duplicates within a source where provenance identifies the sample.
    tag=(s,c,str(structure),str(cond),v,identity if identity is not None else str(id_))
    if tag in seen:return
    seen.add(tag)
    rows[key].append([f,round(v,10) if abs(v)>1e-6 else v,s,str(id_),str(structure),str(cond),c,ext])

for r in json.loads(Path('data/heusler.json').read_bytes()):
    n=3 if r['family']=='Half Heusler' else 4
    add('moment',r['formula'],r['moment_muB']/n,'hh',r['row'],r['structure'],r['family'],[r['polarization_pct'],r['Ms_emu_cm3'],r['formation_eV_atom']])
for r in json.loads(gzip.decompress((out/'magnets.json.gz').read_bytes())):
    add('moment',r[1],r[7],'nm',r[0],r[8])
    add('mae',r[1],r[3],'nk',r[0],r[8],'a−c',[r[2],r[4],r[5]])
    add('mae',r[1],r[5],'nd',r[0],r[8],'d−a',[r[2],r[4],r[3]])
# Preserve the magnetic configuration even for equal net moments.
for r in csvrows('dx.csv'):
    cell=[r[k] for k in ('cell','positions','numbers','local magnetization')]
    sig=hashlib.sha256(json.dumps(cell).encode()).hexdigest()[:20]
    n=int(r['number of atoms in the cell'])
    add('moment',r['composition'],abs(float(r['total magnetization (muB/cell)'] or 'nan'))/n,'dx',r['UUID'],
        r['space group symbol'],r['type']+' · PBE',[sig,r['hull distance (eV/atom)']],sig)
    # Tc columns include both Curie and Neel transitions; do not pool them as pure Tc.
    for method in ('FULL','ASA'):
        y=r['Tc (K)(KKR-'+method+')']
        if y and float(y)>0:
            add('tc',r['composition'],y,'d'+method[0],r['UUID'],r['space group symbol'],r['type']+' · KKR-'+method,[sig],sig)
for r in csvrows('ferro.csv'):
    clean=lambda k:re.sub('<[^>]*>','',r[k])
    add('ps',r['Formula'],r['Polarization'],'sm',clean('Workflow id'),'SG '+r['Polar Spacegroup'],
        clean('Nonpolar id')+' → '+clean('Polar id'),[float(r['Band Gap']),float(r['Energy Difference'])])
for i,r in enumerate(read('piezo.gz')):
    add('piezo',r[1],r[7],'pz',r[0],'SG '+str(r[4]),'最大縦成分')
for i,(f,y) in enumerate(read('expt_gap.gz')):
    add('gap',f,y,'eg',i+1)
for i,r in enumerate(read('double_perovskites_gap.gz')):
    add('gap',r[0],r[-1],'dp',i+1,'二重ペロブスカイト','GLLB-SC')
for i,r in enumerate(read('citrine_thermal_conductivity.gz')):
    add('thermal',r[0],r[1],'th',i+1,'',r[3])
for r in json.loads(Path('data/thermoelectric.json').read_bytes()):
    add('thermal',r['formula'],r['k_W_mK'],'uc',r['row'],r['sample'] or '',str(r['T_K'])+' K · '+str(r['reference']))
for r in csvrows('ion.csv'):
    s=r['Ionic conductivity (S cm-1)']
    add('ion',r['True Composition'],s,'ob',r['ID'],'SG '+r['Space group #'],r['Family']+' · '+r['DOI'])
for r in csvrows('extra1'):
    add('hall',r['formula'],r['norm_h'],'ah',r['id'],'SG '+r['spacegroup'],'Γ = 0.1 meV',[r['gamma_convergence'],r['k_convergence']])

# Split field arrays as pairs, never broadcast a single entropy value over fields.
def series(v):
    if isinstance(v,str) and v.startswith('['):
        try:return json.loads(v)
        except ValueError:return []
    return [v]

book=openpyxl.load_workbook(cache/'cal.xlsx',read_only=True,data_only=True)
it=iter(book.active.values)
header=next(it)
for r in it:
    if r[54] is None:continue
    f=''.join(('H' if i==30 else header[i])+f'{r[i]:.6f}'.rstrip('0').rstrip('.') for i in [*range(5,29),30,31,32,33]
              if isinstance(r[i],(int,float)) and r[i]>0)
    fields,entropy=series(r[53]),series(r[54])
    if len(fields)!=len(entropy):continue
    for j,(field,y) in enumerate(zip(fields,entropy)):
        if not isinstance(field,(float,int)):continue
        add('mce',f,y,'la',str(r[0])+'-'+str(j+1),'',f'{field:g} T · {r[2]}',[r[52],field,r[51],r[34],r[35],r[36]])
for r in csvrows('ct.csv'):
    if 'curie' not in r['specifier'].lower():continue
    if not re.fullmatch(r'\d+(?:\.\d+)?',r['raw_value'].strip()):continue
    if r['units'] not in ('Kelvin^(1.0)','Celsius^(1.0)'):continue
    t=float(r['value'])+(273.15 if r['units'].startswith('Celsius') else 0)
    if t<=0 or t>2500:continue
    names=set(x.strip() for x in r['names'].split(',') if composition(x.strip()))
    if len(names)!=1:continue
    add('tc',names.pop(),t,'ck',r['_id'],'',r['doi'],[float(r['confidence'])],identity=r['doi'])

# Fixed JARVIS release. Match repeated structures by exact lattice, ordered sites and conditions only.
with zipfile.ZipFile(cache/'jar.zip') as z:
    jar=json.load(z.open(z.namelist()[0]))
for r in jar:
    f=r['formula']
    a=r['atoms']
    struct='SG '+str(r['spg_number'])
    sig=hashlib.sha256(json.dumps(a,sort_keys=True).encode()).hexdigest()[:20]
    def jadd(key,y,src,cond):
        add(key,f,y,src,r['jid'],struct,cond,[sig],sig)
    if isinstance(r['magmom_oszicar'],(float,int)):
        jadd('moment',abs(r['magmom_oszicar'])/len(a['elements']),'jm','optB88-vdW')
    jadd('gap',r['optb88vdw_bandgap'],'jg','optB88-vdW')
    jadd('gap',r.get('mbj_bandgap'),'mb','TB-mBJ')
    jadd('piezo',r.get('dfpt_piezo_max_eij'),'jp','DFPT 最大成分')
del jar
if not (cache/'mp.tsv').exists():prepare(cache)
with (cache/'mp.tsv').open() as fh:
    for i,f,y,sg,h in csv.reader(fh,delimiter='\t'):
        add('gap',f,y,'mp',i,'SG '+sg,'PBE',[h],h)
assert int(i)==106112
for key,entries in rows.items():
    print(key,Counter(r[2] for r in entries))
    export(key,entries)
print('Missing/invalid',skip)
