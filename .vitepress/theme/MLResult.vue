<script setup>
import PredictionPlot from './PredictionPlot.vue'
import LearningCurve from './LearningCurve.vue'
import SourceZip from './SourceZip.vue'
import {colors} from './property-meta.mjs'
import {supervised} from './regression.mjs'

import {computed,ref,watchEffect} from 'vue'
import Axes from './Axes.vue'
import {save,fmt} from './research.mjs'
import {range,num} from './atlas.mjs'
import {ticks} from './properties.mjs'
const {result:r,table:t}=defineProps({result:Object,table:Object})
const method=r.config.method,rf=supervised(method),forest=method==='rf',linear=['elastic','pls'].includes(method),pca=method==='pca'
const contributions=forest?r.shap:r.contributions
const effect=forest?'SHAP値':'寄与'
const summary=linear?'標準化回帰係数':forest?'平均絶対SHAP値':'平均絶対寄与'
const params=JSON.stringify(r.config)
const graph=ref(null),current=ref(0),column=ref(-1),local=ref(false)
const header=t.header,names=r.features.map(i=>header[i])
const data=r.index.map(i=>t.rows[i])
const yname=t.key==='property'&&header[r.target]==='property_value'?t.displayName:header[r.target]||'色分けなし'
const selected=computed(()=>data[current.value])
const idcol=header.findIndex(h=>/^(formula|entry|row|source_row|scan|title|material|id|measurement_id|source|assessment|material_id|name|試料|試料名|組成式)$/i.test(h))
const label=i=>t.key==='property'?data[i][1]:idcol>=0?data[i][idcol]:'行 '+(r.index[i]+1)
const xyz=computed(()=>data.map((row,i)=>{
 const v=r.target<0?0:+row[r.target]
 if(!rf)return [...r.xy[i],v]
 if(column.value<0)return [...r.xy[i],r.pred[i]-v]
 return [+row[r.features[column.value]],contributions[i][column.value],v]
}))
const compare=computed(()=>rf&&column.value<0)
const xr=computed(()=>range(compare.value?xyz.value.flatMap(a=>a.slice(0,2)):xyz.value.map(a=>a[0])))
const yr=computed(()=>compare.value?xr.value:range(xyz.value.map(a=>a[1])))
const zlim=computed(()=>{
 let l=Infinity,h=-Infinity
 for(const [,,z] of xyz.value){l=Math.min(l,z);h=Math.max(h,z)}
 if(compare.value){h=Math.max(Math.abs(l),Math.abs(h));l=-h}
 return [l,h]
})
const pc=i=>'PC'+(i+1)+' （'+(r.variance[i]*100).toFixed(1)+'%）'
const xlab=computed(()=>rf?compare.value?'目的変数の値':names[column.value]:pca?pc(0):method==='tsne'?'t-SNE 1':method==='isomap'?'Isomap 1':'UMAP 1')
const ylab=computed(()=>rf?compare.value?'予測値':effect:pca?pc(1):method==='tsne'?'t-SNE 2':method==='isomap'?'Isomap 2':'UMAP 2')
const scale=(v,[l,h])=>(v-l)/(h-l||1)
const positions=computed(()=>xyz.value.map(([x,y])=>[80+574*scale(x,xr.value),390-345*scale(y,yr.value)]))
const highlight=computed(()=>positions.value[current.value])
const byFamily=ref(false)
const legend=t.key==='property'?[...new Set(data.map(row=>row[2]))].sort((a,b)=>a.localeCompare(b)):[]
const paint=computed(()=>{
 if(byFamily.value)return data.map(row=>colors[legend.indexOf(row[2])%colors.length])
 const [l,h]=zlim.value
 return xyz.value.map(([,,z])=>{
  const f=h===l?.1:(z-l)/(h-l)
  const a=f<.5?[21,92,155]:[145,188,173],b=f<.5?[145,188,173]:[210,74,12]
  return 'rgb('+a.map((v,j)=>Math.round(v+(b[j]-v)*(f<.5?2*f:2*f-1))).join(',')+')'
 })
})
watchEffect(()=>{
 const canvas=graph.value
 if(!canvas)return
 const ctx=canvas.getContext('2d')
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,700,465)
 const n=data.length
 ctx.globalAlpha=n>10000?.4:n>2000?.62:.86
 positions.value.forEach(([x,y],i)=>{
  ctx.beginPath();ctx.fillStyle=paint.value[i];ctx.arc(x,y,n>10000?1.6:n>2000?2.7:4.8,0,Math.PI*2);ctx.fill()
 })
 ctx.globalAlpha=1
 const [x,y]=highlight.value
 ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2)
 ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#182d45';ctx.stroke()
},{flush:'post'})
function pick(event){
 const box=graph.value.getBoundingClientRect()
 const x=700*(event.clientX-box.left)/box.width,y=465*(event.clientY-box.top)/box.height
 let best=900
 positions.value.forEach(([a,b],i)=>{
  const d=(a-x)**2+(b-y)**2
  if(d<best){best=d;current.value=i}
 })
}
const bars=computed(()=>{
 if(!rf&&!pca)return []
 const scores=rf?local.value?contributions[current.value]:r.scores:r.axes[0]
 const max=Math.max(1e-20,...scores.map(Math.abs))
 return scores.map((v,i)=>({name:names[i],v,i,width:100*Math.abs(v)/max})).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v))
})
const exportKey=t.sourceKey||t.key
function output(send=save){
 const extra=rf?['ml_prediction','ml_error','ml_base',...names.map(h=>(forest?'SHAP_':'effect_')+h)]:[method+'_1',method+'_2']
 const group=r.group===-2?'row':r.group===-1?'same X':header[r.group]
 const config=[method,yname,names.join('|'),r.config.seed,rf?group:(r.k||''),method==='umap'?r.config.minDist:'',rf?params:'']
 const records=data.map((row,i)=>[...row,r.index[i]+1,...(rf?[r.pred[i],r.pred[i]-r.xy[i][0],r.base,...contributions[i]]:r.xy[i]),...config])
 send(exportKey,[...header,'ml_row',...extra,'ml_method','ml_target','ml_features','ml_seed','ml_split_or_neighbors','ml_min_dist','ml_parameters'],records,'Bussei.jp ML / '+(rf?'test rows only':'standardized X, two coordinates')+' / https://ai.bussei.jp/about#ml',t.sourceRefs)
}
function importance(send=save){
 send(exportKey,rf?['feature',summary,'target','base','seed','parameters']:['feature','PC1_vector','PC2_vector','PC1_fraction','PC2_fraction'],names.map((n,i)=>rf?[n,r.scores[i],yname,r.base,r.config.seed,params]:[n,r.axes[0][i],r.axes[1][i],...r.variance.slice(0,2)]),'Bussei.jp ML / '+method,t.sourceRefs)
}
</script>
<template>
 <div class="ml-results">
  <div class="row">
   <h3>{{rf?'評価データの予測結果':pca?'主成分得点':method==='tsne'?'t-SNE':method==='isomap'?'Isomap':'UMAP'}}　{{fmt(data.length)}} 件</h3>
   <button class="export" @click="output()">{{rf?'予測値と'+effect:'座標と元データ'}}をCSVで保存</button><SourceZip :output="output" :dataset="exportKey"/>
  </div>
  <p class="lab-note" v-if="rf">まず MAE（平均絶対誤差）を学習データの平均値で予測した場合と比べてください。下の図で試料を選ぶと、その予測に対する各変数の寄与を確認できます。</p>
  <div class="metrics" v-if="rf">
   <span v-for="[k,v] in [['学習',fmt(r.train)+' 行'],['予測と実測・計算値の R',r.R==null?'—':num(r.R)],['決定係数 R²',num(r.r2)],['MAE',num(r.mae)],['RMSE',num(r.rmse)],['平均値予測の MAE',num(r.naive)]]" :key="k">{{k}}<b>{{v}}</b></span>
  </div>
  <p v-if="rf" class="lab-note">R は評価用の真値と予測値の Pearson 相関です。R² は決定係数で、R の二乗とは限りません。</p>
  <p v-if="rf&&!forest" class="lab-note">学習用の行だけで標準化しました。{{linear?'係数は説明変数が1標準偏差増えたときの予測値の変化を目的変数の標準偏差で表します。':'学習範囲の外では端の値を維持します。交互作用は含みません。'}} {{method==='pls'?'使用成分数 '+r.steps:r.converged?'反復 '+r.steps+' 回':r.steps+'回で停止しました。収束を確認できないため正則化を強めてください。'}}</p>
  <p v-if="rf&&r.mae>=r.naive" class="lab-note">この分割では平均値を使った予測と比べてMAEが改善していません。説明変数とデータの分け方を確認してください。</p>
  <p v-if="rf&&r.r2<0" class="lab-note">R²が負です。評価データの平均を基準にした場合より二乗誤差が大きくなっています。誤差が大きい試料や分割条件を確認してください。</p>
  <p v-if="rf&&r.r2===null" class="lab-note">評価用の目的変数が一定のため、R²は計算できません。</p>
  <p v-if="r.k" class="lab-note">{{method==='tsne'?'Perplexity':'近傍数'}} は {{r.k}} です。点の近さは探索の目安です。離れた群の距離や面積には物理的な尺度がありません。</p>
  <p v-if="pca" class="lab-note">第2主成分までの累積寄与率は {{((r.variance[0]+r.variance[1])*100).toFixed(1)}}% です。各列を平均0、標準偏差1にそろえました。</p>
  <p class="lab-note" v-if="rf&&r.coverage">学習範囲外 {{r.coverage.count}} / {{data.length}} 件（少なくとも1列で学習時の最小値・最大値を超過）。範囲内でも未知の組み合わせはあり得ます。学習・予測と寄与の算出 {{num(r.elapsed)}} ms（学習曲線の追加計算を除く）。</p>
  <div class="workspace">
   <section class="chart">
    <label v-if="rf">表示する関係<select v-model="column">
     <option :value="-1">目的変数と予測値 ・ {{yname}}</option>
     <option v-for="(n,i) in names" :value="i" :key="i">{{effect}}の依存図 ・ {{n}}</option>
    </select></label>
    <div v-if="legend.length" class="ml-switch">
     <button :aria-pressed="!byFamily" @click="byFamily=false">数値別</button>
     <button :aria-pressed="byFamily" @click="byFamily=true">材料系別</button>
    </div>
    <PredictionPlot v-if="compare" compact :pairs="r.xy" :target="yname" :active="current" :colors="paint" @select="current=$event"/>
    <div v-else class="ml-plot">
     <Axes :x="xr" :y="yr" :x-ticks="ticks(xr)" :y-ticks="ticks(yr)" :xlabel="xlab.slice(0,42)" :ylabel="ylab">

     </Axes>
     <canvas ref="graph" width="1400" height="930" @click="pick" :aria-label="xlab+' と '+ylab+' の散布図'"/>
    </div>
    <div v-if="byFamily"><span v-for="(g,j) in legend" :key="g"><b :style="{color:colors[j%colors.length]}">●</b> {{g}}　</span></div>
    <div v-else-if="r.target>=0" class="ml-scale"><span>{{compare?'予測値 − 目的変数':yname}}</span>{{num(zlim[0])}}<i/>{{num(zlim[1])}}</div>
    <p v-if="!compare" class="lab-note">点を選ぶと試料と値を確認できます。</p>
    <div class="readout" aria-live="polite">
     <div class="row"><b>{{String(label(current)).slice(0,110)}}</b><span>{{current+1}} / {{fmt(data.length)}}</span>
      <div><button class="link" @click="current=(current+data.length-1)%data.length">前へ</button>　<button class="link" @click="current=(current+1)%data.length">次へ</button></div>
     </div>
     <span v-if="r.target>=0">{{yname}}　{{num(+selected[r.target])}}　</span>
     <span v-if="rf">予測 {{num(r.pred[current])}}　差 {{num(r.pred[current]-r.xy[current][0])}}</span>
     <span v-else>座標（{{num(r.xy[current][0])}}, {{num(r.xy[current][1])}}）</span>
    </div>
    <p v-if="rf&&r.coverage?.outside[current]?.length" class="lab-note">選択行で学習範囲を外れる列　<span v-for="j in r.coverage.outside[current]" :key="j">{{names[j]}}（学習 {{num(r.coverage.bounds[j][0])}} ～ {{num(r.coverage.bounds[j][1])}}） </span></p>
    <LearningCurve v-if="r.curve" :points="r.curve" :target="yname"/>
    <details v-if="rf||pca"><summary>選択した行の説明変数</summary><dl><div v-for="j in r.features" :key="j"><dt>{{header[j]}}</dt><dd>{{num(+selected[j])}}</dd></div></dl></details>
   </section>
   <aside class="detail">
    <template v-if="rf||pca">
     <h3>{{rf?local?'選択した試料への寄与':summary:'主成分の係数'}}</h3>
     <div class="ml-switch" v-if="rf">
      <button :aria-pressed="!local" @click="local=false">評価データ全体</button>
      <button :aria-pressed="local" @click="local=true">選択した試料</button>
     </div>
     <p class="small">{{rf?(local?'基準値 '+num(r.base)+' に各列の寄与を足すと予測値になります。':'絶対値順です。列名を押すと変数の値と予測への寄与の関係を確認できます。'):'PC1の係数の絶対値順。右端はPC2の係数です。'}}</p>
     <div class="ml-bars">
      <component :is="rf?'button':'div'" v-for="b in bars" :key="b.i" @click="rf&&(column=b.i)" :class="{active:column===b.i}">
       <span>{{b.name}}</span><b>{{num(b.v)}} <small v-if="pca">　{{num(r.axes[1][b.i])}}</small></b>
       <i :style="{width:b.width+'%',background:b.v<0?'#4286ae':'var(--vp-c-brand-1)'}"/>
      </component>
     </div>
     <p class="small" v-if="rf">寄与はモデルが予測に使った情報を示します。因果効果や独立した物理機構は推定できません。</p>
     <button class="link" @click="importance()">{{rf?summary:'主成分係数と寄与率'}}をCSVで保存</button><SourceZip :output="importance" :dataset="exportKey"/>
    </template>
    <template v-else>
     <h3>選択した試料の説明変数</h3>
     <dl><div v-for="j in r.features" :key="j"><dt>{{header[j]}}</dt><dd>{{num(+selected[j])}}</dd></div></dl>
    </template>
   </aside>
  </div>
 </div>
</template>
<style scoped>
.ml-results{padding-top:clamp(22px,2.6vw,34px)}
.ml-results>.row{row-gap:12px;margin-bottom:20px}
.ml-results>.row h3{line-height:1.5;margin-right:auto}
.metrics{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:20px 24px;margin:22px 0;padding:20px;background:var(--wash);border-radius:10px}
.metrics span{display:flex;flex-direction:column;justify-content:space-between;gap:5px;font-size:13px;line-height:1.5;color:var(--muted)}
.metrics b{display:block;font-size:21px;color:var(--vp-c-text-1);font-variant-numeric:tabular-nums}
.ml-results .workspace{margin-block:32px;row-gap:32px}
.ml-results .ml-plot{position:relative;width:100%;max-width:820px;margin:20px auto}
.ml-results .readout .row{margin-bottom:10px}
.ml-results .detail .small{margin-block:14px;line-height:1.7}
.ml-results .ml-plot svg{height:auto;max-height:none;aspect-ratio:700/465}
.ml-plot canvas{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair}
.ml-scale{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:10px;font-size:13px}
.ml-scale i{width:110px;height:9px;border-radius:4px;background:linear-gradient(90deg,#155c9b,#91bcad,#d24a0c)}
.ml-results .chart select{max-width:100%;min-width:0}
.ml-switch{display:flex;flex-wrap:wrap;gap:8px 18px;font-size:14px;margin:16px 0}
.ml-switch button{padding:4px 0}
.ml-switch button[aria-pressed=true]{color:var(--accent-ink);border-bottom:2px solid currentColor}
.ml-bars,dl{max-height:380px;overflow:auto;margin:15px 0}
.ml-bars>*{display:flex;justify-content:space-between;flex-wrap:wrap;width:100%;gap:5px 10px;padding:6px 0 12px;font-size:14px;text-align:left;position:relative}
.ml-bars i{position:absolute;left:0;bottom:5px;height:4px;border-radius:3px}
.ml-bars b{font-weight:500;font-variant-numeric:tabular-nums}
.ml-bars button:hover,.ml-bars .active{color:var(--accent-ink);text-decoration:underline}
.ml-results summary{cursor:pointer;font-size:14px;margin-top:18px}
@media(max-width:1100px){.metrics{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:639px){
 .ml-scale{display:grid;grid-template-columns:auto minmax(40px,110px) auto;gap:4px 9px;text-align:center;font-variant-numeric:tabular-nums}
 .ml-scale span{grid-column:1/-1}
 .ml-scale i{width:100%}
 .metrics{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 12px;padding:16px}
 .metrics b{font-size:17px}
 .ml-results .ml-plot svg{font-size:20px}
}
</style>
