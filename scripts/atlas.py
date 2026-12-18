"""Extract published data. Usage from repository root: python scripts/atlas.py CACHE NAME."""
import csv, gzip, io, json, re, sys, zipfile, itertools, hashlib
from pathlib import Path
import numpy as np

root=Path(sys.argv[1])
out=Path('data/lab')
out.mkdir(exist_ok=True)
def emit(name,records):
    body=json.dumps(records,allow_nan=False,ensure_ascii=False,separators=(',',':')).encode()
    (out/(name+'.json.gz')).write_bytes(gzip.compress(body,compresslevel=6,mtime=0))
    if '-' not in name: print(name,len(records),len(body))

def magnets():
    from sklearn.preprocessing import StandardScaler
    from umap import UMAP
    result=[]
    features=[]
    for line in (root/'magdb.json').read_text('utf8').splitlines():
        r=json.loads(line)
        if 'data' not in r:continue
        d=r['data']
        a=d['magnetic_anisotropy']
        m=d['magnetic_moment']
        energy=d['formation_energy']['above_hull']['value']
        formula=d['system']['reduced_formula']
        pol=m['magnetic_polarization']['value']
        moment=m['total_magnetic_moment']['value']/len(r['structure']['sites'])
        lattice=r['structure']['lattice']
        per_atom=lattice['volume']/len(r['structure']['sites'])
        elements=list(r['composition'])
        features.append([pol,moment,per_atom,len(elements),d['spacegroup']['number']])
        result.append([r['entry_id'],formula,pol,a['constant']['a-c'],energy,a['constant']['d-a'],a['parameters']['kappa'],round(moment,6),d['spacegroup']['crystal_system'],elements,round(per_atom,6),a['easy_axis']])
    # Four continuous/count features. Space group number is categorical and excluded.
    xy=UMAP(random_state=42,n_neighbors=20,min_dist=0.15,n_jobs=1).fit_transform(StandardScaler().fit_transform(np.asarray(features)[:,:4]))
    for row,coords in zip(result,xy):row.extend(coords.round(4).tolist())
    assert len(result)==3826
    emit('magnets',result)

def xanes():
    from sklearn.decomposition import PCA
    z=zipfile.ZipFile(root/'STANDARDS_DAT.zip')
    records=[]
    for element,start,end in [('Fe',7101,7159),('Mn',6511,6589)]:
        grid=np.arange(start,end+.1,.5)
        group=[]
        for path in z.namelist():
            if not path.endswith('.dat'):continue
            key=path.split('/')[-1].split('_')[1]
            if key.startswith('Mn')!=(element=='Mn'):continue
            raw=np.genfromtxt(io.BytesIO(z.read(path)),delimiter=',',skip_header=1,usecols=(0,-1))
            if not np.isfinite(raw).all() or np.any(np.diff(raw[:,0])<=0) or raw[0,0]>start or raw[-1,0]<end:continue
            y=np.interp(grid,raw[:,0],raw[:,1])
            a,b=np.mean(y[:10]),np.mean(y[-10:])
            if b<=a: continue
            group.append([element,key,path.split('/')[-1],start,((y-a)/(b-a)).round(6).tolist(),y.round(7).tolist()])
        coords=PCA(2).fit_transform([r[4] for r in group])
        for row,c in zip(group,coords):records.append(row+c.round(6).tolist())
    print('usable scans',len(records))
    emit('xanes',records)

def glassmd():
    from scipy.spatial import cKDTree,Voronoi
    from sklearn.cluster import KMeans
    from sklearn.preprocessing import StandardScaler
    results=[]
    features=[]
    configurations=[]
    for f in sorted(root.glob('ML*_1a_*_*.txt')):
        rate,temp,frame=map(int,re.fullmatch(r'ML(\d+)_1a_(\d+)_(\d+).txt',f.name).groups())
        lines=f.read_text().splitlines()
        box=np.array([[float(t) for t in s.split()[:2]] for s in lines if 'lo ' in s])
        L=box[:,1]-box[:,0]
        atoms=np.loadtxt(f,skiprows=lines.index('Atoms # atomic')+1)
        typ=atoms[:,1].astype(int)
        xyz=(atoms[:,2:5]-box[:,0])%L
        assert len(atoms)==2000 and sum(typ==1)==880 and L.min()>16
        tree=cKDTree(xyz,boxsize=L)
        pairs=tree.query_pairs(8,output_type='ndarray')
        v=xyz[pairs[:,0]]-xyz[pairs[:,1]]
        dist=np.linalg.norm(v-L*np.round(v/L),axis=1)
        species=typ[pairs].sum(axis=1)
        edges=np.linspace(0,8,161)
        volumes=4*np.pi*np.diff(edges**3)/3/np.prod(L)
        gr=[]
        for s,n in [(0,2000*1999/2),(2,880*879/2),(3,880*1120),(4,1120*1119/2)]:
            gr.append((np.histogram(dist if not s else dist[species==s],edges)[0]/(volumes*n)).round(5).tolist())
        neighbors=pairs[dist<3.6]
        cn=np.bincount(neighbors.flatten(),minlength=2000)
        zrn=np.bincount(neighbors[typ[neighbors[:,1]]==1,0],minlength=2000)+np.bincount(neighbors[typ[neighbors[:,0]]==1,1],minlength=2000)
        # Periodic images within 6 A. Verify the buffer against all Voronoi vertices.
        copies=[xyz]
        for shift in itertools.product([-1,0,1],repeat=3):
            if any(shift):
                x=xyz+L*shift
                copies.append(x[np.all((x>=-6)&(x<=L+6),axis=1)])
        vor=Voronoi(np.vstack(copies))
        faces=[[] for i in typ]
        for (a,b),verts in zip(vor.ridge_points,vor.ridge_vertices):
            for i in (a,b):
                if i>=2000: continue
                assert -1 not in verts and np.max(np.linalg.norm(vor.vertices[verts]-xyz[i],axis=1))<3
                faces[i].append(len(verts))
        ico=[int(len(fs)==12 and fs.count(5)==12) for fs in faces]
        indices=[[fs.count(k) for k in (3,4,5,6)] for fs in faces]
        features.extend([[int(cn[i]),int(zrn[i]),*indices[i]] for i in range(2000)])
        key=f.stem
        configurations.append((key,[[int(atoms[i,0]),int(typ[i]),*xyz[i].round(4).tolist(),int(cn[i]),ico[i],*indices[i]] for i in range(2000)]))
        results.append([key,rate,temp,frame,gr,round(cn.mean(),5),sum(ico),L.tolist()])
    assert len(results)==40
    clusters=KMeans(n_clusters=4,random_state=42,n_init=10).fit_predict(StandardScaler().fit_transform(features))
    for (key,points),classes in zip(configurations,clusters.reshape(-1,2000)):
        for row,c in zip(points,classes):row.append(int(c))
        emit('glassmd-'+key,points)
    emit('glassmd',results)

def coatings():
    import openpyxl
    wb=openpyxl.load_workbook(root/'oxide.xlsx',data_only=True)
    series=[]
    for letter in 'bcdef':
        rows=list(wb['Fig. 3'+letter].values)
        for j in range(4):
            a,b=(2*j,2*j+1) if letter in 'bc' else (0,j+1)
            series.append([letter,rows[0][b],[[r[a],r[b]] for r in rows[1:] if all(isinstance(r[k],(float,int)) for k in (a,b))]])
    for letter in 'def':
        if letter!='d': continue
        rows=list(wb['Fig. 2'+letter].values)
        for j in range(1,len(rows[0])):
            vals=[[r[0],r[j]] for r in rows[1:] if all(isinstance(r[k],(float,int)) for k in (0,j))]
            if vals:series.append(['2'+letter,rows[0][j],vals])
    emit('coatings',series)

def process():
    z=zipfile.ZipFile(root/'steel_pp_v1_data.zip')
    def load(k):return list(csv.DictReader(io.StringIO(z.read('steel_pp_v1/'+k+'.csv').decode('utf-8-sig'))))
    src={r['source_id']:[r['doi'],int(r['published'][:4])] for r in load('sources')}
    states={r['state_id']:r for r in load('states')}
    data=[]
    for m in load('measurements'):
        s=states[m['state_id']]
        data.append([m[k] for k in 'measurement_id property value unit value_stat value_nature orientation test_method source_location state_id'.split()]+[s[k] for k in 'material_designation steel_class composition_wt_pct processing_route heat_treatment test_temperature_C specimen_type ht_status'.split()]+src[s['source_id']])
    assert len(data)==18663 and len(states)==7341
    emit('process',data)

def transport():
    with (root/'eu.dat').open() as f: rows=list(csv.reader(f))[1:]
    emit('transport',[[round(float(r[3])),float(r[4])/1e4,float(r[12] or r[13])*1e6,1 if r[12] else 2,float(r[3]),i] for i,r in enumerate(rows,1)])

for k in sys.argv[2:]:
    if k not in ('magnets','xanes','glassmd','coatings','process','transport'):raise ValueError(k)
    globals()[k]()
