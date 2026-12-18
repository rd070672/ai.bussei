export const fields = {
  K_VRH:['体積弾性率 K','GPa'], G_VRH:['せん断弾性率 G','GPa'], young_modulus:['ヤング率 E','GPa'],
  poisson_ratio:['ポアソン比 ν',''], elastic_anisotropy:['弾性異方性指数 Aᵁ',''],
  volume_per_atom:['原子あたりの体積','Å³']
}
export const system = n => n<=2?'三斜晶系':n<=15?'単斜晶系':n<=74?'斜方晶系':n<=142?'正方晶系':
  n<=167?'三方晶系':n<=194?'六方晶系':'立方晶系'
export const label = key => fields[key][0]+(fields[key][1]?' ('+fields[key][1]+')':'')
export function number(x) {
  return x!==0 && Math.abs(x)<.01?x.toPrecision(3):Number(x.toFixed(3)).toString()
}
export function matches(row,query) {
  const normalized = query.normalize('NFKC').trim()
  if (!normalized) return true
  const tokens=normalized.split(/[\s,、]+/).filter(Boolean)
  const elements=row.formula.match(/[A-Z][a-z]?/g)
  return tokens.every(token=>{
    if (/^mp-\d+$/i.test(token)) return row.material_id===token.toLowerCase()
    // C と Ca、Co と CO は別として扱う。
    if (/^[A-Za-z][a-z]?$/.test(token)) return elements.includes(token[0].toUpperCase()+token.slice(1))
    return row.formula===token || (/^[a-z0-9()]+$/.test(token)&&row.formula.toLowerCase()===token)
  })
}
export function neighbors(record,database,count=5) {
  const vector=r=>[Math.log(r.K_VRH),Math.log(r.G_VRH),Math.log(r.volume_per_atom),
    Math.log1p(r.elastic_anisotropy)]
  const ref=vector(record)
  return database.records.filter(r=>r.material_id!==record.material_id).map(r=>({
    record:r, distance:Math.hypot(...vector(r).map((v,j)=>(v-ref[j])/database.std[j]))
  })).sort((a,b)=>a.distance-b.distance).slice(0,count)
}

export function csv(rows) {
  const header=['material_id','formula','space_group','crystal_system_ja','nsites','cell_volume_A3',
    'volume_per_atom_A3','K_VRH_GPa','G_VRH_GPa','poisson_ratio','elastic_anisotropy',
    'K_Voigt_GPa','K_Reuss_GPa','G_Voigt_GPa','G_Reuss_GPa','young_modulus_derived_GPa',
    'bussei_kmeans_cluster','method','source_doi','source_version_doi']
  return '\uFEFF'+[header,...rows.map(r=>[
    r.material_id,r.formula,r.space_group,system(r.space_group),r.nsites,r.volume,r.volume_per_atom,
    r.K_VRH,r.G_VRH,r.poisson_ratio,r.elastic_anisotropy,r.K_Voigt,r.K_Reuss,r.G_Voigt,r.G_Reuss,
    r.young_modulus,r.cluster,'DFT','10.5061/dryad.h505v','10.6084/m9.figshare.7108787.v2'
  ])].map(row=>row.join(',')).join('\r\n')+'\r\n'
}
