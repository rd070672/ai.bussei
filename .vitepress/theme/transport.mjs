// n,p in 10^19 cm^-3, mobilities in cm²/(V s), resistivity in µΩ cm.
// Central orbit of an ellipsoid, B in the xz plane. Axes in inverse angstroms.
export function orbit(a,b,c,deg){
 const t=deg*Math.PI/180
 const r=a*c/Math.hypot(a*Math.sin(t),c*Math.cos(t))
 const area=Math.PI*r*b
 return [deg,area,area*1e20*1.054571817e-34/(2*Math.PI*1.602176634e-19),r]
}
export function drude(n,p,muN,muP){
 const e=1.602176634e-19
 return Array.from({length:181},(_,i)=>{
  const b=(i-90)/10
  function channel(d,m){
   const x=e*d*1e25*m*1e-4/(1+(m*1e-4*b)**2)
   return [x,x*m*1e-4*b]
  }
  const [s,a]=channel(n,muN),[t,h]=channel(p,muP)
  const factor=1e8/((s+t)**2+(h-a)**2)
  return [b,(s+t)*factor,(h-a)*factor]
 })
}
export function harmonics(rows){
 const all=rows.filter(([x])=>x>=0&&x<360)
 const n=all.length
 // Reject partial scans and irregular grids instead of interpreting them as Fourier amplitudes.
 if(n<13||all.some(([x],i)=>Math.abs(x-360*i/n)>.0001))throw Error('0°から360°未満の等間隔データを13点以上指定してください。')
 return Array.from({length:6},(_,j)=>{
  const sum=f=>all.reduce((s,[x,v])=>s+v*f(x*(j+1)*Math.PI/180),0)*2/n
  const c=sum(Math.cos),s=sum(Math.sin)
  return [j+1,c,s,Math.hypot(c,s)]
 })
}
