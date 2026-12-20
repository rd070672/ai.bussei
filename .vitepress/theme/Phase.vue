<script setup>
import MlLink from './MlLink.vue'
import {ref,shallowRef,computed,watch} from 'vue'
import Axes from './Axes.vue'
import {unique,phaseRows,save,fmt} from './research.mjs'
const {data}=defineProps({data:Array})
const symbols=unique(data.flatMap(r=>r.elements)).sort()
import {orient,experiment} from './phase-tools.mjs'
const query=new URLSearchParams(globalThis.location?.search)
const request=query.get('system')
const initial=data.find(d=>[...d.elements].sort().join('-')===request)?.elements||['Fe','Si']
const unavailable=ref(request&&[...initial].sort().join('-')!==request)
const first=ref(initial[0]),second=ref(initial[1]),tdb=ref(''),unit=ref('K'),phase=ref('')
const diagrams=shallowRef([]),error=ref(false),readout=ref(''),reload=ref(0)
const extra=ref([]),measured=shallowRef([]),message=ref(''),filename=ref('')
const diagram=computed(()=>diagrams.value[0])
const pairs=computed(()=>data.filter(r=>r.elements.includes(first.value)))
const others=computed(()=>unique(pairs.value.flatMap(r=>r.elements)).filter(e=>e!==first.value).sort())
const candidates=computed(()=>pairs.value.filter(r=>r.elements.includes(second.value)))
const picked=computed(()=>candidates.value.find(r=>r.tdb===tdb.value)||candidates.value[0])
watch(first,()=>{if(!others.value.includes(second.value))second.value=others.value[0]})
watch([first,second],()=>{unavailable.value=false;extra.value=[];measured.value=[];message.value=filename.value=''})
watch(picked,()=>{extra.value=extra.value.filter(k=>k!==picked.value?.tdb)})
const selection=computed(()=>[picked.value,...candidates.value.filter(r=>extra.value.includes(r.tdb))].filter(Boolean))
watch([selection,reload],async ([items],_,invalidate)=>{
 const controller=new AbortController()
 invalidate(()=>controller.abort())
 error.value=false;diagrams.value=[];phase.value='';readout.value=''
 if(!items.length)return
 tdb.value=items[0].tdb
 const b=second.value
 try{
  const groups=await Promise.all(unique(items.map(x=>x.bucket)).map(async i=>{
   const res=await fetch('/data/phase-'+i+'.json',{signal:controller.signal})
   if(!res.ok)throw Error()
   return res.json()
  }))
  if(!controller.signal.aborted)diagrams.value=items.map(item=>orient(groups.flat().find(d=>d.tdb===item.tdb),b))
 }catch{if(!controller.signal.aborted)error.value=true}
},{immediate:true})
async function addPoints(event){
 const file=event.target.files[0],b=second.value,a=first.value
 event.target.value=''
 if(!file)return
 measured.value=[];message.value=filename.value=''
 try{
  if(file.size>1e6)throw Error()
  const points=experiment(await file.text(),b)
  if(a===first.value&&b===second.value){measured.value=points;filename.value=file.name}
 }catch{message.value='列名、モル分率（0〜1）、温度（K）を確認してください。上限は1 MB・5,000点です。'}
}
const temp=t=>unit.value==='K'?t:t-273.15
watch([phase,unit],()=>{readout.value=''})
const temperatureBounds=computed(()=>{
 let lo=Infinity,hi=-Infinity
 const include=t=>{lo=Math.min(lo,t);hi=Math.max(hi,t)}
 for(const d of diagrams.value){
  d.T_range.forEach(include)
  for(const r of d.regions.flat())r.T.forEach(include)
  for(const p of d.invariants)include(p.T)
 }
 measured.value.forEach(p=>include(p.t))
 return [temp(lo),temp(hi)]
})
const phases=computed(()=>unique(diagrams.value.flatMap(d=>d.regions.flat().map(r=>r.phase))).sort())
const labels=a=>a.map(r=>r.phase).join(' + ')
const show=a=>!phase.value||a.some(r=>r.phase===phase.value)
const layers=computed(()=>diagrams.value.map((d,i)=>({...d,color:['group-B','group-D','group-C'][i],dash:['','9 4','3 3'][i],
 lines:d.regions.filter(show),reactions:d.invariants.filter(r=>show(r.points)&&r.points.length).map(r=>({...r,xs:r.points.map(p=>p.x*100)}))})))
const coords=(r,sx,sy)=>r.x.map((v,i)=>sx(v*100).toFixed(2)+','+sy(temp(r.T[i])).toFixed(2)).join(' ')
const rows=computed(()=>diagrams.value.flatMap(d=>phaseRows(d,phase.value)))
const exportData=(write=save)=>write('phase',['assessment','component_A','component_B','type','region_id','phases','phase','mole_fraction_B','T_K','assessment_reference','assessment_doi'],rows.value,'Bussei.jp / selected boundary and invariant points, ORCHID v2026.10.1')
</script>
<template>
 <p v-if="unavailable" role="status">{{request}} 系は未収録です。表示中の例は Fe–Si 系です。</p>
 <div class="controls">
  <label>元素 1<select v-model="first"><option v-for="e in symbols" :key="e">{{e}}</option></select></label>
  <label>元素 2<select v-model="second"><option v-for="e in others" :key="e">{{e}}</option></select></label>
  <label>熱力学評価<select v-model="tdb"><option v-for="r in candidates" :key="r.tdb">{{r.tdb}}</option></select></label>
  <label>温度<select v-model="unit"><option>K</option><option>°C</option></select></label>
  <label v-if="diagram">含まれる相<select v-model="phase"><option value="">すべて</option><option v-for="p in phases" :key="p">{{p}}</option></select></label>
  <button class="export push" :disabled="!rows.length" @click="exportData()">座標をCSVで保存</button>
  <MlLink :output="exportData" :disabled="!rows.length"/>
 </div>
 <div v-if="candidates.length>1" class="compare">
  <strong>重ね描き</strong>　比較する評価を最大2件追加
  <div><label v-for="r in candidates.filter(r=>r.tdb!==picked.tdb)" :key="r.tdb"><input type="checkbox" v-model="extra" :value="r.tdb" :disabled="extra.length>=2&&!extra.includes(r.tdb)"> {{r.tdb}}</label></div>
 </div>
 <details class="compare">
  <summary>手元の実験点を重ねる</summary>
  <label>CSV の列名は x_{{second}}（モル分率 0〜1）と T_K（温度 K）<input type="file" accept=".csv" @change="addPoints"></label>
  <p v-if="message" role="alert">{{message}}</p>
  <p v-if="measured.length">{{filename}}　{{measured.length}} 点（表示のみ） <button class="link" @click="measured=[]">外す</button></p>
 </details>
 <p v-if="error" role="alert">読み込めませんでした。<button @click="reload++" class="link">再試行</button></p>
 <p v-else-if="!diagram" role="status">相境界を読み込んでいます…</p>
 <div v-else class="workspace">
  <section class="chart">
   <div class="row"><h3>{{diagram.elements.join('–')}} 系</h3><span>{{fmt(rows.length)}} 点</span></div>
   <Axes :x="[0,100]" :y="temperatureBounds" :xlabel="diagram.elements[1]+' のモル分率（%）'" :ylabel="'温度（'+unit+'）'" v-slot="{sx,sy}">
    <g v-for="d in layers" :key="d.tdb" :class="d.color">
    <g v-for="(pair,i) in d.lines" :key="i" :stroke-dasharray="d.dash" fill="none" stroke="var(--point)" stroke-width="2.3" @pointerenter="readout=d.tdb+'　'+labels(pair)" @click="readout=d.tdb+'　'+labels(pair)">
     <title>{{d.tdb}} {{labels(pair)}}</title>
     <polyline v-for="(curve,j) in pair" :key="j" :points="coords(curve,sx,sy)"/>
    </g>
    <line v-for="(v,i) in d.reactions" :key="'inv'+i" :x1="sx(Math.min(...v.xs))" :x2="sx(Math.max(...v.xs))" :y1="sy(temp(v.T))" :y2="sy(temp(v.T))" stroke="var(--point)" stroke-dasharray="2 5" stroke-width="1.6"/>
    </g>
    <circle v-for="(p,i) in measured" :key="i" :cx="sx(p.x*100)" :cy="sy(temp(p.t))" r="4" stroke="currentColor" fill="var(--vp-c-bg)"><title>{{p.x}} / {{temp(p.t)}} {{unit}}</title></circle>
   </Axes>
   <div class="legend"><span v-for="(d,i) in layers" :key="d.tdb" :class="d.color" style="color:var(--point)">{{['━','┅','┄'][i]}} {{d.tdb}}</span>細い点線　不変反応<span v-if="measured.length">○ 実験点</span></div>
   <p class="readout">{{readout||'境界線に触れると、共存する相を表示します。'}}</p>
   <a v-if="['Al-Zn','Al-Mg','Cu-Mg'].includes([first,second].sort().join('-'))" class="link" :href="'/equilibrium?system='+[first,second].sort().join('-')">有限温度の相分率を確認 →　</a>
   <a class="link" :href="'/stability?system='+[first,second].sort().join('-')">同じ系の0 Kデータを確認 →</a>
  </section>
  <aside class="detail">
   <h3>不変反応</h3>
   <p class="hint">各相の {{diagram.elements[1]}} 濃度（mol%）。同一の反応を複数回検出した場合も原データの記録を残しています。</p>
   <section v-for="d in layers" :key="d.tdb">
   <h4>{{d.tdb}}</h4>
   <div style="max-height:215px;overflow:auto">
    <p v-if="!d.reactions.length">選択範囲に不変反応の記録がありません。<button v-if="phase" class="link" @click="phase=''">すべての相を表示</button></p>
    <p v-for="(v,i) in d.reactions" :key="i"><b>{{temp(v.T).toFixed(2)}} {{unit}}</b><br>
     <span v-for="(p,j) in v.points" :key="j">{{p.phase}} ({{(p.x*100).toFixed(2)}})　</span></p>
   </div>
   <h4>評価の出典</h4><p class="small">{{d.original_source.citation}} <a v-if="d.original_source.doi" :href="'https://doi.org/'+d.original_source.doi">DOI ↗</a></p>
   </section>
   <p class="small">SGTE の熱力学データを使った pycalphad の計算結果です。CSV は常に K とモル分率（0〜1）で保存します。端成分付近に計算上の線が残る場合があります。</p>
  </aside>
 </div>
</template>

<style scoped>
.compare{font-size:14px;margin:12px 0}
.compare label{display:inline-flex;align-items:center;gap:6px;margin:6px 18px 0 0;flex-wrap:wrap}
.compare summary{cursor:pointer}
.detail section{border-top:1px solid var(--line);margin-top:14px;padding-top:10px}
</style>
