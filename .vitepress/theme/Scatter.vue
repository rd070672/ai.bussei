<script setup>
import { computed, ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { fields, label, number } from './materials.mjs'

const props = defineProps({rows:Array, selected:Object})
const emit = defineEmits(['choose'])
const x = ref('K_VRH'), y = ref('G_VRH')
const host=ref(), width=ref(620), hover=ref(null)
const top=14, left=54, right=16
const height=computed(()=>width.value<450?262:314)
const bottom=computed(()=>height.value-36)
let observer
onMounted(()=>{
  observer=new ResizeObserver(([entry])=>{width.value=Math.max(180,Math.floor(entry.contentRect.width))})
  observer.observe(host.value)
})
onBeforeUnmount(()=>observer?.disconnect())
watch([x,y,()=>props.rows],()=>{hover.value=null})
function scale(key,low,high,n) {
  const values=props.rows.map(r=>r[key])
  const min=Math.min(...values), max=Math.max(...values)
  const span=max-min || Math.abs(max)*.18 || 1
  const unit=10**Math.floor(Math.log10(span/n))
  const step=[1,2,2.5,5,10].find(v=>v*unit>=span/n)*unit
  const start=Math.max(0,Math.floor((min-span*.05)/step)*step)
  const end=Math.ceil((max+span*.05)/step)*step
  const pos=v=>low+(v-start)*(high-low)/(end-start)
  const ticks=Array.from({length:Math.round((end-start)/step)+1},(_,i)=>{
    const v=start+i*step
    return {pos:pos(v),label:Number(v.toPrecision(6)).toString()}
  })
  return {pos,ticks}
}
const horizontal=computed(()=>scale(x.value,left,width.value-right,width.value<410?3:6))
const vertical=computed(()=>scale(y.value,bottom.value,top,5))
const points=computed(()=>props.rows.map(row=>({row,px:horizontal.value.pos(row[x.value]),py:vertical.value.pos(row[y.value])})))
const current=computed(()=>points.value.find(p=>p.row.material_id===props.selected?.material_id))
function nearest(e) {
  const rect=e.currentTarget.getBoundingClientRect()
  let nearest=null, d=e.pointerType==='touch'?24:14
  for(const point of points.value) {
    const r=Math.hypot(point.px-(e.clientX-rect.left),point.py-(e.clientY-rect.top))
    if(r<d) {d=r;nearest=point}
  }
  return nearest
}
function choose(e) {
  const point=nearest(e)
  if(point) emit('choose',point.row)
  hover.value=null
}
</script>
<template>
  <div class="axes">
    <label v-for="axis in ['x','y']" :key="axis">
      {{ axis==='x'?'横軸':'縦軸' }}
      <select v-if="axis==='x'" v-model="x">
        <option v-for="(_,key) in fields" :key="key" :value="key" :disabled="key===y">{{label(key)}}</option>
      </select>
      <select v-else v-model="y">
        <option v-for="(_,key) in fields" :key="key" :value="key" :disabled="key===x">{{label(key)}}</option>
      </select>
    </label>
  </div>
  <div class="plot" ref="host">
    <svg :width="width" :height="height" role="img" :aria-label="label(x)+'と'+label(y)+'の散布図。'+rows.length+'件。下の一覧からも選択できます。'"
        @pointermove="hover=nearest($event)" @pointerleave="hover=null" @click="choose">
      <g v-for="t in vertical.ticks" :key="t.pos">
        <line :x1="left" :x2="width-right" :y1="t.pos" :y2="t.pos"/>
        <text :x="left-9" :y="t.pos+4" text-anchor="end">{{t.label}}</text>
      </g>
      <g v-for="t in horizontal.ticks" :key="t.pos">
        <line :x1="t.pos" :x2="t.pos" :y1="top" :y2="bottom"/>
        <text :x="t.pos" :y="bottom+21" text-anchor="middle">{{t.label}}</text>
      </g>
      <circle v-for="p in points" :key="p.row.material_id" :class="'group-'+p.row.cluster"
        :cx="p.px" :cy="p.py" :r="rows.length>300?3.1:4.4" opacity=".73" fill="var(--point)"/>
      <circle v-if="current" class="mark" :cx="current.px" :cy="current.py" r="7.5"/>
      <circle v-if="hover" class="mark" :cx="hover.px" :cy="hover.py" r="6"/>
    </svg>
    <div v-if="hover" class="tooltip" :style="{left:Math.max(0, Math.min(width-187,hover.px+10))+'px',top:(hover.py>86?hover.py-82:hover.py+12)+'px'}">
      <b>{{hover.row.formula}}</b> · {{hover.row.material_id}}<br>
      横 {{number(hover.row[x])}} {{fields[x][1]}}<br>
      縦 {{number(hover.row[y])}} {{fields[y][1]}}
    </div>
  </div>
</template>
<style scoped>
.axes {display:flex;gap:16px;flex-wrap:wrap}
.axes label {display:flex;flex:1;gap:9px;align-items:center;font-size:13px;min-width:210px;color:var(--vp-c-text-2)}
.axes select {flex:1;min-width:0;font-size:14px}
.plot {margin-top:15px;position:relative}
svg {display:block;cursor:crosshair;max-width:100%}
svg * {pointer-events:none}
line {stroke:var(--vp-c-divider);stroke-width:.8}
text {fill:var(--vp-c-text-2);font-size:12px;font-variant-numeric:tabular-nums}
.mark {stroke:var(--vp-c-text-1);stroke-width:2;fill:none}
.tooltip {position:absolute;pointer-events:none;max-width:185px;padding:8px 12px;border-radius:6px;background:var(--vp-c-text-1);color:var(--vp-c-bg);font-size:13px;line-height:1.5;box-shadow:var(--vp-shadow-2)}
@media(max-width:600px){.axes{gap:7px}.axes select{font-size:16px}}
</style>
