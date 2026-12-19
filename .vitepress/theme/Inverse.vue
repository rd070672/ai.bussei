<script setup>
import {ref,computed,onMounted,shallowRef} from 'vue'
import {steelCandidates,rank} from './design.mjs'
import {parseCsv} from './local-csv.mjs'
import {save} from './research.mjs'
const mode=ref('extra'),steel=shallowRef(),own=shallowRef(),error=ref(''),dx=ref(1),dy=ref(1),tx=ref(1500),ty=ref(15),priority=ref(50),only=ref(false),pick=ref('')
onMounted(async()=>{
 try{
  const res=await fetch('/data/steel.json')
  if(!res.ok)throw Error()
  steel.value=steelCandidates(await res.json())
 }catch{error.value='鋼のデータを開けませんでした。再読み込みしてください。'}
})
const input=computed(()=>mode.value==='own'?own.value.rows:steel.value?.[mode.value]||[])
const names=computed(()=>mode.value==='own'?own.value.names:['引張強さ (MPa)','伸び (%)'])
const list=computed(()=>Number.isFinite(tx.value)&&Number.isFinite(ty.value)?rank(input.value,dx.value,dy.value,tx.value,ty.value,priority.value/100):[])
const visible=computed(()=>list.value.filter(r=>!only.value||r.pareto))
const current=computed(()=>visible.value.find(p=>p.id===pick.value)||visible.value[0])
function change(){
 dx.value=dy.value=1;priority.value=50;only.value=false;pick.value=''
 tx.value=mode.value==='own'?input.value[0].x:1500
 ty.value=mode.value==='own'?input.value[0].y:15
}
function scale(k,lo,hi){
 const a=input.value.map(d=>d[k]),x=Math.min(...a),y=Math.max(...a)
 return {min:x,max:y,at:v=>x===y?(lo+hi)/2:lo+(hi-lo)*(v-x)/(y-x)}
}
const X=computed(()=>scale('x',85,545)),Y=computed(()=>scale('y',290,18))
const fmt=x=>Number(x.toPrecision(5))
async function load(e){
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
  if(file.size>2e6)throw Error('2 MB以下にしてください。')
  const [h,...a]=parseCsv(new TextDecoder('utf8',{fatal:true}).decode(await file.arrayBuffer()))
  if(h.length!==3||a.length>5000||new Set(a.map(r=>r[0])).size!==a.length)throw Error('重複しない試料名と数値2列、5,000行以内で用意してください。')
  const rows=a.map(([id,x,y],i)=>{
   if(!id.trim()||![x,y].every(v=>v.trim()&&Number.isFinite(+v)))throw Error((i+2)+'行目の試料名と数値を確認してください。')
   return {id,x:+x,y:+y,kind:'入力'}
  })
  own.value={names:h.slice(1),rows}
  error.value='';mode.value='own';change()
 }catch(err){error.value=err.message}
}
function download(){
 save(mode.value==='own'?'inverse':'steel',['ID','kind',...names.value,'Pareto','meets_targets','gap','target_X','target_Y','direction_X','direction_Y','weight_X','nearest_distance',...(mode.value==='own'?[]:steel.value.columns)],visible.value.map(p=>[p.id,p.kind,p.x,p.y,+p.pareto,+p.hit,p.gap,tx.value,ty.value,dx.value,dy.value,priority.value/100,p.nearest??'',...p.v||[]]),'Bussei / Pareto and inverse distance weighted 5-neighbor predictions')
}
</script>
<template>
 <div class="controls">
  <label>探索対象<select v-model="mode" @change="change"><option value="extra">鋼の候補組成（推定）</option><option value="base">鋼の実測値</option><option v-if="own" value="own">手元のCSV</option></select></label>
  <label>CSVで候補を比較（試料名、物性1、物性2）<input type="file" accept=".csv" @change="load"></label>
 </div>
 <p v-if="error" role="alert">{{error}}</p>
 <p v-if="!input.length">候補を準備しています。</p>
 <template v-else>
  <div class="controls">
   <label>{{names[0]}}<input v-model.number="tx" type="number" step="any"></label>
   <label>物性1の条件<select v-model="dx"><option :value="1">以上</option><option :value="-1">以下</option></select></label>
   <label>{{names[1]}}<input v-model.number="ty" type="number" step="any"></label>
   <label>物性2の条件<select v-model="dy"><option :value="1">以上</option><option :value="-1">以下</option></select></label>
   <label>物性1の重み {{priority}}%<input type="range" min="1" max="99" v-model.number="priority"></label>
  </div>
  <p v-if="!list.length" role="alert">目標値を両方入力してください。</p>
  <template v-else>
   <div class="row">
    <b>両条件を満たす候補 {{list.filter(p=>p.hit).length}} / {{list.length}} 件</b>
    <button class="secondary" @click="only=!only" :aria-pressed="only">{{only?'全件を表示':'パレート最適な候補のみ表示'}}</button>
    <button class="export" @click="download">表示中の候補をCSVで保存</button>
   </div>
   <div class="grid-two">
    <div>
     <p>{{names[1]}}</p>
     <svg viewBox="0 0 596 338" aria-label="2つの物性とパレート最適候補">
      <g v-for="i in [0,.25,.5,.75,1]" :key="i">
       <path :d="'M85 '+(290-272*i)+'H545'" stroke="currentColor" opacity=".16"/>
       <text x="76" :y="295-272*i" text-anchor="end">{{fmt(Y.min+i*(Y.max-Y.min))}}</text>
       <text :x="85+460*i" y="320" text-anchor="middle">{{fmt(X.min+i*(X.max-X.min))}}</text>
      </g>
      <g stroke="currentColor" stroke-dasharray="5 4">
       <path v-if="tx>=X.min&&tx<=X.max" :d="'M'+X.at(tx)+' 18V290'"/>
       <path v-if="ty>=Y.min&&ty<=Y.max" :d="'M85 '+Y.at(ty)+'H545'"/>
      </g>
      <circle v-for="p in visible" :key="p.id" :cx="X.at(p.x)" :cy="Y.at(p.y)" :r="p.pareto?5:3.5" :fill="p.pareto?'var(--accent)':'#7398af'" @click="pick=p.id"><title>{{p.id}}</title></circle>
      <circle :cx="X.at(current.x)" :cy="Y.at(current.y)" r="8" stroke="currentColor" fill="none" pointer-events="none"/>
     </svg>
     <p style="text-align:center">{{names[0]}}</p><p class="small">橙はパレート最適候補。破線は図の範囲内にある目標値です。</p>
    </div>
    <div class="panel">
     <b>{{current.kind}}　{{current.id}}　{{current.hit?'目標達成':'目標未達'}}</b>
     <p>{{names[0]}}　{{fmt(current.x)}}<br>{{names[1]}}　{{fmt(current.y)}}</p>
     <p v-if="current.v">添加元素（wt.%）<br>{{current.v.map((v,j)=>v?steel.columns[j].split('_')[0]+' '+fmt(v):'').filter(Boolean).join('、')}}</p>
     <p v-if="mode==='extra'" class="small">組成の近い2試料の中間を提案します。近傍5点からの推定で、熱処理条件は考慮していません。</p>
    </div>
   </div>
   <p v-if="mode==='extra'" class="panel">組成ごとの交差検証（{{steel.base.length}}件）での平均絶対誤差は、引張強さ {{steel.mae.x.toFixed(1)}} MPa、伸び {{steel.mae.y.toFixed(2)}} ポイントです。個々の候補の誤差はこれより大きくなる場合があります。</p>
   <p class="small">図の点または表の試料名を選んでください。表は目標に近い順に最大100件を表示します。</p>
   <div class="tabular"><table><thead><tr><th>試料</th><th>{{names[0]}}</th><th>{{names[1]}}</th><th>不足度</th><th>パレート最適</th></tr></thead>
    <tbody><tr v-for="p in visible.slice(0,100)" :key="p.id"><td><button class="link" @click="pick=p.id">{{p.id}}</button></td><td>{{fmt(p.x)}}</td><td>{{fmt(p.y)}}</td><td>{{fmt(p.gap)}}</td><td>{{p.pareto?'○':'—'}}</td></tr></tbody>
   </table></div>
  </template>
 </template>
</template>
<style scoped>circle{cursor:pointer}</style>
