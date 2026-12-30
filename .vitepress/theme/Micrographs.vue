<script setup>
import {downloadResult} from './interaction-events.mjs'
import {computed,ref,shallowRef,watch,onMounted} from 'vue'
import {segment,threshold,demo} from './micrograph.mjs'
import {save} from './research.mjs'
const a=shallowRef(demo(false)),b=shallowRef(null),domain=ref(false),error=ref(''),canvas=ref(null)
const mode=ref('auto'),manual=ref(125),scale=ref(1),unit=ref('px'),min=ref(10),edges=ref(true),dark=ref(false),view=ref('overlay')
const training=ref([[],[]]),label=ref(1)
const fmt=n=>n==null?'—':Number(n.toPrecision(5))
const result=computed(()=>{
 try{
  const {gray,w,h}=a.value
  if(b.value&&(b.value.w!==w||b.value.h!==h))throw Error('比較には同じ幅・高さの画像を指定してください。')
  let cut=manual.value,negative=dark.value
  if(mode.value==='auto')cut=threshold(gray)
  if(mode.value==='train'){
   if(training.value.some(g=>!g.length))throw Error('原画像の対象と背景をそれぞれ1点以上クリックしてください。')
   const [bg,fg]=training.value.map(g=>g.reduce((s,p)=>s+p,0)/g.length)
   if(bg===fg)throw Error('明るさの違う点を選んでください。')
   cut=Math.floor((bg+fg)/2);negative=fg<bg
  }
  const s=unit.value==='px'?1:scale.value
  return {...segment(gray,w,h,{cut,dark:negative,min:domain.value?1:min.value,edges:!domain.value&&edges.value,scale:s},domain.value?b.value?.gray:null),cut}
 }catch(e){return {error:e.message}}
})
const r=result
const bins=computed(()=>{
 const ds=r.value.rows.map(v=>v[3])
 if(!ds.length)return []
 const max=Math.max(...ds)
 return Array.from({length:10},(_,i)=>({upper:max*(i+1)/10,n:ds.filter(d=>Math.min(9,Math.floor(d/max*10))===i).length}))
})
function clear(){training.value=[[],[]];label.value=1}
function example(isDomain){
 a.value=demo(isDomain);b.value=isDomain?demo(true,true):null;domain.value=isDomain;clear()
 mode.value='auto';view.value='overlay';error.value='';unit.value='px';dark.value=false;edges.value=true;min.value=10
}
async function read(e,second=false){
 const f=e.target.files[0];e.target.value=''
 if(!f)return
 error.value=''
 try{
  if(!['image/png','image/jpeg'].includes(f.type)||f.size>20000000)throw Error('20 MB以下のPNGまたはJPEGを選んでください。')
  const bmp=await createImageBitmap(f)
  const w=bmp.width,h=bmp.height
  if(w*h>4194304||Math.max(w,h)>8192){bmp.close();throw Error('約419万画素以内、各辺8192 px以内に切り出してください。')}
  const c=document.createElement('canvas');c.width=w;c.height=h
  const ctx=c.getContext('2d');ctx.drawImage(bmp,0,0);bmp.close()
  const p=ctx.getImageData(0,0,w,h).data
  const gray=Uint8ClampedArray.from({length:w*h},(_,i)=>.299*p[4*i]+.587*p[4*i+1]+.114*p[4*i+2])
  if(second){
   if(w!==a.value.w||h!==a.value.h)throw Error('基準画像と異なる大きさです。')
   b.value={gray,w,h,name:f.name};view.value='flip'
  }else{
   a.value={gray,w,h,name:f.name};b.value=null;clear();view.value='overlay';unit.value='px';mode.value='auto'
  }
 }catch(e){error.value=e.message}
}
function draw(){
 if(!canvas.value)return
 const c=canvas.value,{w,h,gray}=a.value
 c.width=w;c.height=h
 const ctx=c.getContext('2d'),img=ctx.createImageData(w,h),out=img.data,v=r.value.error?'raw':view.value
 for(let i=0;i<gray.length;i++){
  let g=v==='after'&&b.value?b.value.gray[i]:v==='mask'?(r.value.seen[i]===2?255:0):gray[i]
  out[i*4]=out[i*4+1]=out[i*4+2]=g;out[i*4+3]=255
  if(v==='overlay'&&(domain.value?r.value.boundary[i]:r.value.seen[i]===2)||v==='flip'&&r.value.flip?.[i]){
   out[i*4]=248;out[i*4+1]=108;out[i*4+2]=20
  }
 }
 ctx.putImageData(img,0,0)
}
watch([r,view,a,b],draw,{flush:'post'})
watch(domain,()=>{view.value='overlay'})
watch(mode,v=>{if(v==='train')view.value='raw'})
onMounted(draw)
function train(e){
 if(mode.value!=='train')return
 const {w,h,gray}=a.value,rect=canvas.value.getBoundingClientRect()
 const x=Math.floor((e.clientX-rect.left)*w/rect.width),y=Math.floor((e.clientY-rect.top)*h/rect.height)
 if(x>=0&&x<w&&y>=0&&y<h)training.value[label.value].push(gray[y*w+x])
}
function png(){
 canvas.value.toBlob(blob=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='analysis.png';downloadResult(a);setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 })
}
function download(){
 const v=r.value
 const meta=['unit','unit_per_px','threshold','raw_fraction','selected_fraction']
 const values=[unit.value,unit.value==='px'?1:scale.value,v.cut,v.raw,v.fraction]
 if(domain.value)save('domains',[...meta,'wall_per_unit','x_intercept','y_intercept','changed_fraction'],[[...values,v.wall,v.widthX,v.widthY,v.change]])
 else save('grains',['id','pixels','area','diameter','circularity','x_px','y_px','edge',...meta],v.rows.map(row=>[...row,...values]))
}
</script>
<template>
 <div class="controls">
  <label>対象<select v-model="domain"><option :value="false">組織・粒子</option><option :value="true">磁区</option></select></label>
  <label>基準画像（PNG・JPEG）<input type="file" accept=".png,.jpg,.jpeg" @change="read($event)"></label>
  <label v-if="domain">比較画像（位置合わせ済み）<input type="file" accept=".png,.jpg,.jpeg" @change="read($event,true)"></label>
  <button class="secondary" @click="example(!domain)">{{domain?'組織':'磁区'}}の例を開く</button>
 </div>
 <div class="controls">
  <label>抽出方法<select v-model="mode"><option value="auto">自動（大津法）</option><option value="manual">手動しきい値</option><option value="train">クリックで2クラス学習</option></select></label>
  <label v-if="mode==='manual'">しきい値 {{manual}}<input type="range" min="0" max="255" v-model.number="manual"></label>
  <label v-if="mode!=='train'">抽出する側<select v-model="dark"><option :value="false">明部</option><option :value="true">暗部</option></select></label>
  <label>長さの単位<select v-model="unit"><option>px</option><option>nm</option><option>µm</option></select></label>
  <label v-if="unit!=='px'">1 px の長さ<input type="number" step="any" min="0" v-model.number="scale"></label>
  <template v-if="!domain"><label>最小面積 (px²)<input type="number" min="1" v-model.number="min"></label>
  <button class="secondary" :aria-pressed="edges" @click="edges=!edges">{{edges?'端に触れる粒子を除外中':'端の粒子も含む'}}</button></template>
 </div>
 <p role="alert" v-if="error">{{error}}</p>
 <div v-if="mode==='train'" class="row">
  <label>教師点の種類<select v-model="label"><option :value="1">対象 {{training[1].length}} 点</option><option :value="0">背景 {{training[0].length}} 点</option></select></label>
  <button @click="clear" class="link">教師点を消す</button>
  <span>種類を選び、画像をクリックしてから「重ね合わせ」で確認します。</span>
 </div>
 <div class="grid-two">
  <div>
   <label>画像の表示<select v-model="view"><option value="raw">原画像（濃淡）</option><option value="overlay">重ね合わせ</option><option value="mask">二値画像</option><template v-if="domain&&b"><option value="after">比較画像</option><option value="flip">明暗が反転した箇所</option></template></select></label>
   <canvas ref="canvas" aria-label="抽出画像" @click="train"/>
   <p class="small">{{a.name}}　{{a.w}} × {{a.h}} px <span v-if="domain&&b">／ 比較 {{b.name}}</span></p>
  </div>
  <p v-if="r.error" role="alert">{{r.error}}</p>
  <div v-else>
   <div class="panel">
    <b>抽出面積率 {{fmt(100*r.raw)}}%　しきい値 {{r.cut}}</b>
    <template v-if="!domain">
     <p>採用領域 {{r.rows.length}} 個　面積率 {{fmt(100*r.fraction)}}%</p>
     <p>平均円相当径 {{fmt(r.mean)}} {{unit}}</p>
    </template>
    <template v-else>
     <p>平均切片長（横 / 縦） {{fmt(r.widthX)}} / {{fmt(r.widthY)}} {{unit}}</p>
     <p>境界長密度 {{fmt(r.wall)}} {{unit}}⁻¹</p>
     <p v-if="b">明暗の反転面積率 {{fmt(100*r.change)}}%</p>
    </template>
   </div>
   <template v-if="!domain&&r.rows.length">
    <b>円相当径の分布　上限（{{unit}}）と個数</b>
    <div class="bin" v-for="item in bins" :key="item.upper"><span>{{fmt(item.upper)}}</span><i :style="{width:100*item.n/Math.max(...bins.map(q=>q.n))+'%'}"></i>{{item.n}}</div>
   </template>
   <p v-else-if="!domain">採用領域がありません。抽出する側や最小面積を確認してください。</p>
   <div class="controls"><button class="export" @click="download" :disabled="!domain&&!r.rows.length">結果をCSVで保存</button><button class="secondary" @click="png">表示画像をPNGで保存</button></div>
  </div>
 </div>
</template>
<style scoped>
canvas{display:block;width:100%;height:auto;margin:10px auto;cursor:crosshair}
.bin{display:grid;grid-template-columns:76px 1fr 50px;align-items:center;gap:12px;font-size:13px}
.bin i{height:8px;background:var(--accent)}
</style>
