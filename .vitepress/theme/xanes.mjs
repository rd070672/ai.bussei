import {derivative,mean,mix,rmse} from './measure.mjs'

// All spectra are sampled at 0.5 eV. Use only central differences for edge positions.
export function peakEnergy(y,start){
 const d=derivative(y).slice(1,-1)
 return start+.5*(1+d.indexOf(Math.max(...d)))
}
export function edgeName(row){
 return row[0]+' '+(row[9]==='L3'?'L₃':'K')
}
export function doi(row){
 return row[8]||'10.5281/zenodo.22554443'
}
export function explained(rows){
 const center=rows[0][4].map((_,i)=>mean(rows.map(r=>r[4][i])))
 const total=rows.reduce((s,r)=>s+rmse(center,r[4])**2*center.length,0)
 return [6,7].map(j=>total?rows.reduce((s,r)=>s+r[j]**2,0)/total:0)
}
export function rankScans(rows,target){
 const peak=peakEnergy(target,rows[0][3])
 return rows.map((r,i)=>({i,peak:peakEnergy(r[4],r[3]),error:rmse(target,r[4])}))
  .map(r=>({...r,delta:r.peak-peak})).sort((a,b)=>a.error-b.error)
}
// Each sample contributes its first valid scan. Exclude all replicates of the target.
export function bestPair(rows,target,exclude){
 const refs=[...new Set(rows.map(r=>r[1]))].filter(k=>k!==exclude).map(k=>rows.find(r=>r[1]===k))
 let best=null
 for(let i=0;i<refs.length;i++)for(const b of refs.slice(i+1)){
  const a=refs[i],fit=mix(target,a[4],b[4])
  if(fit&&(!best||fit.error<best.error))best={a:a[1],b:b[1],error:fit.error}
 }
 return best
}

export function analysisTable(rows,index,own,a,b,pca){
 const key=rows[0][10]||'xanes'
 const refs=pca?rows:own?[a,b]:[rows[index],a,b]
 const urls=[...new Set(refs.map(doi))]
 const source=edgeName(rows[0])+' · '+urls.join(' / ')
 if(pca)return [key,['scan','sample','doi','peak_eV','PC1','PC2'],
  rows.map(r=>[r[2],r[1],doi(r),peakEnergy(r[4],r[3]),r[6],r[7]]),source+' · PCA on published spectra only',urls]
 const y=own||rows[index][4],d=derivative(y),fit=mix(y,a[4],b[4])
 const da=derivative(a[4]),db=derivative(b[4])
 const label=own?'local_normalized':rows[index][2]
 const note=own?'User data normalized locally. Source and license apply to references only.':'Normalized spectra.'
 return [key,['energy_eV',label,'dmu_dE','A_'+a[2],'B_'+b[2],'dA_dE','dB_dE','fit','target_minus_fit','weight_A','weight_B','RMSE','target_doi','A_doi','B_doi'],
  y.map((v,i)=>[rows[0][3]+.5*i,v,d[i],a[4][i],b[4][i],da[i],db[i],fit?.fit[i],fit?v-fit.fit[i]:null,fit?.f,fit?1-fit.f:null,fit?.error,own?'':doi(rows[index]),doi(a),doi(b)]),
  source+' · '+note+' Two-reference least squares, weights sum to one.',urls]
}
