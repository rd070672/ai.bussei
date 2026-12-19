export function threshold(gray){
 const hist=new Uint32Array(256)
 let total=0
 for(const v of gray){hist[v]++;total+=v}
 let left=0,sum=0,best=-1,value=0
 for(let i=0;i<255;i++){
  left+=hist[i];sum+=hist[i]*i
  const right=gray.length-left
  if(!left||!right)continue
  const gap=left*right*(sum/left-(total-sum)/right)**2
  if(gap>best){best=gap;value=i}
 }
 if(best<0)throw Error('明暗差がありません。')
 return value
}
export function segment(gray,w,h,opts,second){
 const {scale,cut,dark,min,edges}=opts
 if(!Number.isFinite(scale)||scale<=0)throw Error('1ピクセルの長さは正数で入力してください。')
 if(!Number.isInteger(min)||min<1)throw Error('最小面積は正の整数です。')
 if(gray.length!==w*h||second&&second.length!==gray.length)throw Error('画像の大きさが一致しません。')
 const mask=gray.map(v=>Number(dark?v<=cut:v>cut))
 const flip=second?second.map((v,i)=>Number((v>cut)!==(gray[i]>cut))):null
 const boundary=new Uint8Array(w*h),seen=boundary.slice(),stack=new Int32Array(w*h)
 let fg=0,crossX=0,crossY=0,flipped=0,kept=0,area=0,diam=0
 const rows=[]
 for(let j=0;j<mask.length;j++){
  const x=j%w
  if(x&&mask[j]!==mask[j-1]){crossX++;boundary[j]=1}
  if(j>=w&&mask[j]!==mask[j-w]){crossY++;boundary[j]=1}
  if(flip?.[j])flipped++
  if(!mask[j])continue
  fg++
  if(seen[j])continue
  let size=0,end=1,border=false,perim=0,sx=0,sy=0
  stack[0]=j;seen[j]=1
  function visit(a){
   if(!mask[a]){perim++;return}
   if(!seen[a]){seen[a]=1;stack[end++]=a}
  }
  while(size<end){
   const i=stack[size++],u=i%w,v=Math.floor(i/w)
   sx+=u+.5;sy+=v+.5
   if(u===0||u===w-1||v===0||v===h-1)border=true
   if(u)visit(i-1);else perim++
   if(u<w-1)visit(i+1);else perim++
   if(v)visit(i-w);else perim++
   if(v<h-1)visit(i+w);else perim++
  }
  if(size<min||edges&&border)continue
  if(rows.length>=20000)throw Error('検出領域が2万個を超えました。最小面積を大きくしてください。')
  const d=2*Math.sqrt(size/Math.PI)*scale
  rows.push([rows.length+1,size,size*scale**2,d,4*Math.PI*size/perim**2,sx/size,sy/size,+border])
  for(let k=0;k<size;k++)seen[stack[k]]=2
  kept+=size;area+=size*scale**2;diam+=d
 }
 const n=w*h
 return {mask,seen,flip,boundary,rows,raw:fg/n,fraction:kept/n,area,mean:rows.length?diam/rows.length:null,
  change:flip?flipped/n:null,wall:(crossX+crossY)/(n*scale),
  widthX:crossX?(w-1)*h*scale/crossX:null,widthY:crossY?(h-1)*w*scale/crossY:null}
}
export function demo(domain,after=false){
 const w=480,h=320
 const gray=Uint8Array.from({length:w*h},(_,i)=>{
  const x=i%w,y=Math.floor(i/w)
  const on=domain?Math.sin((x+11*Math.sin(y/40)+(after&&y>95?19:0))/17)>0:
    Math.hypot(x%60-30,y%53-26)<(8+((Math.floor(x/60)*5+Math.floor(y/53)*3)%15))
  return (on?190:48)+Math.round(14*Math.cos(x*.37)*Math.sin(y*.28))
 })
 return {gray,w,h,name:'模擬画像'}
}
