"""NIMS HeuslerDB_elecDOS v1.0, full cubic 241229. CC BY 4.0.
Terumasa Tadano, https://doi.org/10.48505/nims.5794
Derived window integrals per atom (total) or per Sc–Zn site (projected), no SOC matrix elements.
Usage: python scripts/magnetostriction_dos.py <archive.tar.xz> <output.json.gz>
Reads JSON members as streams. Does not extract archive paths.
"""
import sys, json, tarfile, gzip, re, hashlib
from pathlib import Path
import numpy as np

columns = ['formula','uuid','V_A3_atom','DOS_up','DOS_down','P_EF','d_up_eV','d_down_eV',
           'd_split_eV','t2g_up','t2g_down','eg_up','eg_down','d_width_up_eV','d_width_down_eV',
           'd_peak_up','d_peak_down','d_occ_diff','d_overlap']
d3=set('Sc Ti V Cr Mn Fe Co Ni Cu Zn'.split())

def reduce_member(name,raw):
    formula,uuid=Path(name).stem.split('_')
    doc=json.loads(raw)
    sites=doc['structure']['sites']
    atoms=len(sites)
    assert len(doc['pdos'])==atoms
    syms=[s['species'][0]['element'] for s in sites]
    grid=np.asarray(doc['energies'])-doc['efermi']
    assert np.all(np.diff(grid)>0)
    volume=doc['structure']['lattice']['volume']/atoms
    row=[formula,uuid,volume]
    if '-1' not in doc['densities'] or grid[0]>-.1 or grid[-1]<.1:
        return row
    spins=['1','-1']
    window=np.linspace(-.1,.1,41)
    def ef(d):
        return np.trapezoid(np.interp(window,grid,d),window)/.2
    up,dn=[ef(doc['densities'][s])/atoms for s in spins]
    row.extend([up,dn,(up-dn)/(up+dn) if up+dn>1e-5 else None])
    if not d3.intersection(syms) or grid[0]>-6 or grid[-1]<3:
        return row
    orbitals=['dxy','dyz','dxz','dz2','dx2']
    pd=np.zeros((2,len(orbitals),len(grid)))
    n3=0
    for site,element in zip(doc['pdos'],syms):
        if element in d3:
            pd+=np.array([[site[o]['densities'][s] for o in orbitals] for s in spins])
            n3+=1
    pd/=n3
    t=[ef(x) for x in pd[:,:3].sum(axis=1)]
    eg=[ef(x) for x in pd[:,3:].sum(axis=1)]
    x=np.linspace(-6,3,901)
    ud=np.array([np.interp(x,grid,p) for p in pd.sum(axis=1)])
    integ=np.trapezoid(ud,x,axis=1)
    if min(integ)<=1e-6:
        return row
    center=np.trapezoid(ud*x,x,axis=1)/integ
    sigma=np.sqrt(np.trapezoid((x-center[:,None])**2*ud,x,axis=1)/integ)
    occ=np.trapezoid(ud[:,:601],x[:601],axis=1)
    overlap=np.trapezoid(np.minimum(*ud),x)/np.trapezoid(np.maximum(*ud),x)
    return row+[*center,center[1]-center[0],*t,*eg,*sigma,*ud.max(axis=1),occ[0]-occ[1],overlap]

def main():
    path=Path(sys.argv[1])
    with path.open('rb') as stream:
        sha=hashlib.file_digest(stream,'sha256').hexdigest()
    print('SHA256',sha,flush=True)
    if sha != 'd658ef83ca7b65b6648944b32deffa66aa498868efa037d1ef8c02fbaa033f23':
        raise ValueError('Check release and checksum')
    rows=[]
    with tarfile.open(path,'r|xz',bufsize=1024*1024) as tf:
        for m in tf:
            if not m.isfile() or not m.name.endswith('.json'):continue
            row=reduce_member(m.name,tf.extractfile(m).read())
            values=[round(float(v),6) if v is not None else None for v in row[2:]]
            rows.append(row[:2]+values+[None]*(len(columns)-len(row)))
            if len(rows)%1000==0:print(len(rows),flush=True)
    rows.sort()
    assert len(set(r[1] for r in rows))==len(rows)
    print(len(rows),sum(r[3]!=None for r in rows),sum(r[6]!=None for r in rows),flush=True)
    data=json.dumps([columns,*rows],separators=(',',':'),allow_nan=False)
    Path(sys.argv[2]).write_bytes(gzip.compress(data.encode(),mtime=0))
if __name__=='__main__':
    main()
