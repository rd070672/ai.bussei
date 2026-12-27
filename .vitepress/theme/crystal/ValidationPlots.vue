<script setup>
import {computed,ref} from 'vue'
import charts from './validation.json' with {type:'json'}
const props=defineProps({properties:Array,method:String,names:Object})
defineEmits(['select'])
const dft=ref(true)
const items=computed(()=>charts.map((c,i)=>i===2&&dft.value?c.dft:c))
const tick=(c,i)=>Number((c.lo+(c.hi-c.lo)*i/(c.ticks-1)).toPrecision(4))
const fmt=x=>x<.001?x.toExponential(2):Number(x.toPrecision(4))
function draw(el,series){
 const raw=atob(series.points),ctx=el.getContext('2d')
 ctx.clearRect(0,0,el.width,el.height)
 ctx.fillStyle='rgba(124,76,230,0.36)'
 const read=i=>(raw.charCodeAt(i)+256*raw.charCodeAt(i+1))/65535
 for(let i=0;i<raw.length;i+=4){
   ctx.beginPath()
   ctx.arc(4+read(i)*512,516-read(i+2)*512,3,0,Math.PI*2)
   ctx.fill()
 }
}
const vDots={mounted:(el,b)=>draw(el,b.value),updated:(el,b)=>{if(b.value!==b.oldValue)draw(el,b.value)}}
</script>
<template>
 <div class="validation" id="validation">
  <h2>物性別の予測性能</h2>
  <div class="model-options">
   <button type="button" v-for="(name,m) in names" :key="m" :aria-pressed="method===m" @click="$emit('select',m)">{{name}}</button>
  </div>
  <p class="hint">横軸は参照値、縦軸は予測値です。破線は両者が一致する位置を示します。MSE の単位は各物性の単位の二乗です。</p>
  <label class="bulk-ref"><span>体積弾性率の参照値</span>
   <select v-model="dft"><option :value="true">DFT · 348</option><option :value="false">ML · 3,088</option></select>
  </label>
  <div class="plots">
   <figure v-for="(c,i) in items" :key="i">
    <figcaption><strong>{{properties[i][0]}}</strong> <small>{{properties[i][1]}}</small></figcaption>
    <div class="scores"><b>R² {{c[method].r2.toFixed(3)}}</b><span>MSE {{fmt(c[method].mse)}}</span></div>
    <div class="plot">
     <svg viewBox="0 0 250 236" aria-hidden="true">
      <g v-for="k in c.ticks" :key="k">
       <path :d="'M'+(49+184*(k-1)/(c.ticks-1))+' 10v184M49 '+(194-184*(k-1)/(c.ticks-1))+'h184'" stroke="currentColor" opacity=".17"/>
       <text :x="49+184*(k-1)/(c.ticks-1)" y="209">{{tick(c,k-1)}}</text>
       <text x="44" :y="198-184*(k-1)/(c.ticks-1)" style="text-anchor:end">{{tick(c,k-1)}}</text>
      </g>
      <path d="M49 194L233 10" stroke="currentColor" stroke-dasharray="4 3" opacity=".8"/>
      <text x="141" y="228">参照値</text><text transform="translate(11 102) rotate(-90)">予測値</text>
     </svg>
     <canvas v-dots="c[method]" width="520" height="520" role="img" :aria-label="properties[i][0]"></canvas>
    </div>
    <small>{{i===2&&!dft?'ML':'DFT'}} · n = {{c.n.toLocaleString()}}</small>
   </figure>
  </div>
  <p class="hint">検証用の既知構造を使った比較です。ML は別モデルの教師値です。ヤング率とポアソン比には DFT 弾性率から換算した値を使います。</p>
 </div>
</template>
<style scoped>
.validation{scroll-margin-top:110px}
.model-options,.scores,.bulk-ref{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px}
.model-options button,.bulk-ref select{border:1px solid var(--line);border-radius:8px;padding:6px 11px;font-size:14px}
.model-options button[aria-pressed=true]{background:var(--vp-c-brand-1);color:white}
.validation .bulk-ref select{width:auto;background:var(--wash);color:inherit}
.plots{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:16px 0}
.plots figure{margin:0;min-width:0;border:1px solid var(--line);border-radius:12px;padding:12px 9px 7px;text-align:center}
figcaption{font-size:14px;line-height:1.5;min-height:42px;display:flex;align-items:center;flex-wrap:wrap;gap:2px 6px;justify-content:center}
.scores{justify-content:center;font-size:13px;line-height:1.4;font-variant-numeric:tabular-nums}
.scores b{color:var(--vp-c-brand-1)}
.plot{position:relative;max-width:290px;margin:auto}
.plot svg{width:100%;height:auto}
.plot svg text{font-size:11px;text-anchor:middle}
.plot canvas{position:absolute;left:19.025%;top:3.63%;width:74.75%;height:auto;pointer-events:none}
.plots small{font-size:12px;color:var(--muted)}
@media(max-width:1000px){.plots{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:570px){.plots{gap:6px}.plots figure{padding:7px 2px}figcaption{font-size:12px;min-height:52px}.scores{font-size:11px;gap:1px 5px}.plot svg text{font-size:13px}}
@media(max-width:355px){.plots{grid-template-columns:1fr}}
</style>
