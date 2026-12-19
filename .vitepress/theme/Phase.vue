<script setup>
import MlLink from './MlLink.vue'
import {ref,shallowRef,computed,watch} from 'vue'
import Axes from './Axes.vue'
import {unique,phaseRows,save,fmt} from './research.mjs'
const {data}=defineProps({data:Array})
const symbols=unique(data.flatMap(r=>r.elements)).sort()
const first=ref('Ag'),second=ref('Cu'),tdb=ref('AgCu-00Moo.tdb'),unit=ref('K'),phase=ref('')
const diagram=shallowRef(),error=ref(false),readout=ref(''),reload=ref(0)
const pairs=computed(()=>data.filter(r=>r.elements.includes(first.value)))
const others=computed(()=>unique(pairs.value.flatMap(r=>r.elements)).filter(e=>e!==first.value).sort())
const candidates=computed(()=>pairs.value.filter(r=>r.elements.includes(second.value)))
const picked=computed(()=>candidates.value.find(r=>r.tdb===tdb.value)||candidates.value[0])
watch(first,()=>{if(!others.value.includes(second.value))second.value=others.value[0]})
watch([picked,reload],async ([item],_,invalidate)=>{
 const controller=new AbortController()
 invalidate(()=>controller.abort())
 error.value=false;diagram.value=null;phase.value='';readout.value=''
 if(!item)return
 tdb.value=item.tdb
 try{
  const response=await fetch('/data/phase-'+item.bucket+'.json',{signal:controller.signal})
  if(!response.ok)throw Error('fetch')
  const d=(await response.json()).find(r=>r.tdb===item.tdb)
  if(!d)throw Error('assessment')
  if(!controller.signal.aborted)diagram.value=d
 }catch{if(!controller.signal.aborted)error.value=true}
},{immediate:true})
const temp=t=>unit.value==='K'?t:t-273.15
watch([phase,unit],()=>{readout.value=''})
const temperatureBounds=computed(()=>{
 const d=diagram.value
 let [lo,hi]=d.T_range
 for(const r of d.regions.flat())for(const t of r.T){lo=Math.min(lo,t);hi=Math.max(hi,t)}
 for(const p of d.invariants){lo=Math.min(lo,p.T);hi=Math.max(hi,p.T)}
 return [temp(lo),temp(hi)]
})
const phases=computed(()=>unique(diagram.value.regions.flat().map(r=>r.phase)).sort())
const labels=a=>a.map(r=>r.phase).join(' + ')
const show=a=>!phase.value||a.some(r=>r.phase===phase.value)
const lines=computed(()=>diagram.value.regions.filter(show))
const invariants=computed(()=>diagram.value.invariants.filter(r=>show(r.points)&&r.points.length).map(r=>({...r,xs:r.points.map(p=>p.x*100)})))
const coords=(r,sx,sy)=>r.x.map((v,i)=>sx(v*100).toFixed(2)+','+sy(temp(r.T[i])).toFixed(2)).join(' ')
const rows=computed(()=>diagram.value?phaseRows(diagram.value,phase.value):[])
const exportData=(write=save)=>write('phase',['assessment','component_A','component_B','type','region_id','phases','phase','mole_fraction_B','T_K','assessment_reference','assessment_doi'],rows.value,'Bussei.jp / selected boundary and invariant points, ORCHID v2026.10.1')
</script>
<template>
 <div class="controls">
  <label>元素 1<select v-model="first"><option v-for="e in symbols" :key="e">{{e}}</option></select></label>
  <label>元素 2<select v-model="second"><option v-for="e in others" :key="e">{{e}}</option></select></label>
  <label>熱力学評価<select v-model="tdb"><option v-for="r in candidates" :key="r.tdb">{{r.tdb}}</option></select></label>
  <label>温度<select v-model="unit"><option>K</option><option>°C</option></select></label>
  <label v-if="diagram">含まれる相<select v-model="phase"><option value="">すべて</option><option v-for="p in phases" :key="p">{{p}}</option></select></label>
  <button class="export push" :disabled="!rows.length" @click="exportData()">座標をCSVで保存</button>
  <MlLink :output="exportData" :disabled="!rows.length"/>
 </div>
 <p v-if="error" role="alert">読み込めませんでした。<button @click="reload++" class="link">再試行</button></p>
 <p v-else-if="!diagram" role="status">相境界を読み込んでいます…</p>
 <div v-else class="workspace">
  <section class="chart">
   <div class="row"><h3>{{diagram.elements.join('–')}} 系</h3><span>{{fmt(rows.length)}} 点</span></div>
   <Axes :x="[0,100]" :y="temperatureBounds" :xlabel="diagram.elements[1]+' のモル分率（%）'" :ylabel="'温度（'+unit+'）'" v-slot="{sx,sy}">
    <g v-for="(pair,i) in lines" :key="i" :class="pair.some(r=>r.phase==='LIQUID')?'group-D':'group-B'" fill="none" stroke="var(--point)" stroke-width="2.3" @pointerenter="readout=labels(pair)" @click="readout=labels(pair)">
     <title>{{labels(pair)}}</title>
     <polyline v-for="(curve,j) in pair" :key="j" :points="coords(curve,sx,sy)"/>
    </g>
    <line v-for="(v,i) in invariants" :key="'inv'+i" :x1="sx(Math.min(...v.xs))" :x2="sx(Math.max(...v.xs))" :y1="sy(temp(v.T))" :y2="sy(temp(v.T))" stroke="currentColor" stroke-dasharray="6 4" stroke-width="1.6"/>
   </Axes>
   <div class="legend"><span class="group-D"><i/>液相を含む境界</span><span class="group-B"><i/>その他の境界</span>破線　不変反応</div>
   <p class="readout">{{readout||'境界線に触れると、共存する相を表示します。'}}</p>
  </section>
  <aside class="detail">
   <h3>不変反応</h3>
   <p class="hint">各相の {{diagram.elements[1]}} 濃度（mol%）。同一の反応を複数回検出した場合も原データの記録を残しています。</p>
   <div style="max-height:255px;overflow:auto">
    <p v-if="!invariants.length">選択範囲に不変反応の記録がありません。<button v-if="phase" class="link" @click="phase=''">すべての相を表示</button></p>
    <p v-for="(v,i) in invariants" :key="i"><b>{{temp(v.T).toFixed(2)}} {{unit}}</b><br>
     <span v-for="(p,j) in v.points" :key="j">{{p.phase}} ({{(p.x*100).toFixed(2)}})　</span></p>
   </div>
   <h4>評価の出典</h4><p class="small">{{diagram.original_source.citation}} <a v-if="diagram.original_source.doi" :href="'https://doi.org/'+diagram.original_source.doi">DOI ↗</a></p>
   <p class="small">SGTE の熱力学データを使った pycalphad の計算結果です。CSV は常に K とモル分率（0〜1）で保存します。端成分付近に計算上の線が残る場合があります。</p>
  </aside>
 </div>
</template>
