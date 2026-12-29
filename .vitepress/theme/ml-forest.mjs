// CART with bootstrap resampling. Node frequencies include bootstrap multiplicities.
const mean=(ids,y)=>ids.reduce((s,i)=>s+y[i],0)/ids.length
function tree(X,y,ids,depth,rng,maxDepth){
 const p=X[0].length
 const node={n:ids.length,value:mean(ids,y)}
 if(depth===maxDepth||ids.length<4)return node
 const vars=Array.from({length:p},(_,i)=>i)
 let best=0,feature,cut
 for(let j=0;j<Math.ceil(p*2/3);j++){
  const k=j+Math.floor(rng()*(p-j))
  ;[vars[j],vars[k]]=[vars[k],vars[j]]
  const f=vars[j],order=ids.slice().sort((a,b)=>X[a][f]-X[b][f])
  let left=0
  for(let i=1;i<=order.length-2;i++){
   left+=y[order[i-1]]-node.value
   const a=X[order[i-1]][f],b=X[order[i]][f]
   if(i<2||a===b)continue
   const gain=left*left*(1/i+1/(ids.length-i))
   if(gain>best){best=gain;feature=f;cut=a+(b-a)/2;if(cut>=b)cut=a}
  }
 }
 if(feature==null)return node
 const a=[],b=[]
 for(const id of ids)(X[id][feature]<=cut?a:b).push(id)
 return {...node,feature,cut,left:tree(X,y,a,depth+1,rng,maxDepth),right:tree(X,y,b,depth+1,rng,maxDepth)}
}

export function predictTree(node,x){
 while(node.left)node=x[node.feature]<=node.cut?node.left:node.right
 return node.value
}

// Exact path-dependent SHAP. Each leaf contributes a product of branch fractions
// for unknown variables and indicator functions for known variables. Merge repeat
// splits on a variable first. The Shapley integral has degree <= depth - 1.
// Four-point Gauss-Legendre on [0,1] integrates degree <=7 exactly.
const quadrature=[[.06943184420297371,.17392742256872692],[.33000947820757187,.32607257743127307],[.6699905217924281,.32607257743127307],[.9305681557970262,.17392742256872692]]
export function explain(root,x,out=Array(x.length).fill(0)){
 const feats=[],zero=[],one=[],factors=[]
 function walk(node){
  if(!node.left){
   for(const [t,w] of quadrature){
    let product=w*node.value
    for(let j=0;j<feats.length;j++){
     factors[j]=zero[j]*(1-t)+one[j]*t
     product*=factors[j]
    }
    for(let j=0;j<feats.length;j++)out[feats[j]]+=product*(one[j]-zero[j])/factors[j]
   }
   return
  }
  const f=node.feature,old=feats.indexOf(f)
  const i=old<0?feats.length:old
  if(old<0){feats.push(f);zero[i]=one[i]=1}
  const a=zero[i],b=one[i],left=x[f]<=node.cut
  zero[i]=a*node.left.n/node.n;one[i]=left?b:0;walk(node.left)
  zero[i]=a*node.right.n/node.n;one[i]=left?0:b;walk(node.right)
  if(old<0)feats.pop()
  else {zero[i]=a;one[i]=b}
 }
 walk(root)
 return out
}
export function partition(groups,rng){
 const keys=[...new Set(groups)]
 if(keys.length<4)throw Error('評価用に分けるグループが4つ未満です。分割の基準を変更してください。')
 for(let j=keys.length-1;j>0;j--){
  const i=Math.floor(rng()*(j+1))
  ;[keys[i],keys[j]]=[keys[j],keys[i]]
 }
 const held=new Set(keys.slice(0,Math.round(keys.length*.2)))
 const train=[],test=[]
 groups.forEach((v,i)=>(held.has(v)?test:train).push(i))
 if(train.length<10||test.length<2)throw Error('学習用10行、評価用2行以上になるようグループまたはデータを変更してください。')
 return {train,test}
}
export function forest(X,y,groups,rng,notify=()=>{},maxDepth=8,split,curve=false){
 if(!Number.isInteger(maxDepth)||maxDepth<1||maxDepth>8)throw Error('木の深さは1〜8を指定してください。')
 const {train,test}=split??partition(groups,rng)
 const p=X[0].length,nTrees=48
 if(!train.some(i=>y[i]!==y[train[0]]))throw Error('学習用の目的変数が一定です。別の列を指定してください。')
 const fitted=curve?train.map(()=>0):null
 const pred=test.map(()=>0),shap=test.map(()=>Array(p).fill(0))
 let base=0
 for(let k=0;k<nTrees;k++){
  const root=tree(X,y,train.map(()=>train[Math.floor(rng()*train.length)]),0,rng,maxDepth)
  if(curve)train.forEach((i,j)=>{fitted[j]+=predictTree(root,X[i])/nTrees})
  base+=root.value/nTrees
  test.forEach((i,j)=>{
   pred[j]+=predictTree(root,X[i])/nTrees
   if(!split)explain(root,X[i],shap[j])
  })
  if(k%4===3)notify((k+1)/nTrees)
 }
 const scores=Array(p).fill(0)
 let ss=0,err=0,ae=0,naive=0
 const avg=mean(test,y),training=mean(train,y)
 test.forEach((i,j)=>{
  ss+=(y[i]-avg)**2;err+=(y[i]-pred[j])**2
  ae+=Math.abs(y[i]-pred[j]);naive+=Math.abs(y[i]-training)
  shap[j].forEach((v,f)=>{shap[j][f]=v/nTrees;scores[f]+=Math.abs(v)/(test.length*nTrees)})
 })
 return {trainMae:fitted&&fitted.reduce((sum,p,j)=>sum+Math.abs(p-y[train[j]]),0)/train.length,test,pred,shap,base,scores,train:train.length,r2:ss===0?null:1-err/ss,mae:ae/test.length,rmse:Math.sqrt(err/test.length),naive:naive/test.length}
}
