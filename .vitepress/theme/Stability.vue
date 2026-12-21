<script setup>
import {computed,onMounted,ref,shallowRef} from 'vue'
import {convexHull} from './phase-tools.mjs'
import {parseCsv} from './local-csv.mjs'
import {numberValue} from './ml-data.mjs'
import Axes from './Axes.vue'
import {save} from './research.mjs'
const mp=(key,model)=>({
 key,label:'MP 2026.09.28 · '+model,
 citation:'Materials Project · A. Jain et al. · 10.1063/1.4812323 · https://registry.opendata.aws/materials-project/ · CC BY 4.0 · https://materialsproject.org/about/terms · BY-C subset, hull recomputed by Bussei.jp'
})
const providers=[
 mp('mp2026','GGA/GGA+U/r²SCAN'),
 mp('mp2026gga','GGA/GGA+U'),
 mp('mp2026r2','r²SCAN'),
 {key:'jarvis',label:'JARVIS-DFT v11',citation:'K. Choudhary · 10.6084/m9.figshare.6815699.v11 · CC BY 4.0'},
 {key:'mp2018',label:'Materials Project（2018年版）',citation:'A. Jain et al. · 10.6084/m9.figshare.7227749.v1 · MIT'}
]
const preferred=ref('mp2026')
const sets=shallowRef([]),first=ref('Fe'),second=ref('Si'),error=ref(''),missing=ref('')
const custom=shallowRef(null),temp=ref(0),focus=ref(null),file=ref()
const system=computed(()=>[first.value,second.value].sort().join('-'))
const keys=computed(()=>[...new Set(sets.value.flatMap(s=>Object.keys(s.data)))].map(k=>k.split('-')))
const symbols=computed(()=>[...new Set(keys.value.flat())].sort())
const others=computed(()=>keys.value.filter(p=>p.includes(first.value)).flat().filter(e=>e!==first.value).sort())
function update(){
 if(!others.value.includes(second.value))second.value=others.value[0]
 custom.value=null;temp.value=0;focus.value=null;missing.value=error.value=''
 file.value.value=''
}
onMounted(async()=>{
 try{
  const results=await Promise.allSettled(providers.map(async p=>{
   const r=await fetch('/thermo/binary-'+p.key+'.json')
   if(!r.ok)throw Error()
   return {...p,data:await r.json()}
  }))
  sets.value=results.filter(r=>r.status==='fulfilled').map(r=>r.value)
  if(!sets.value.length)throw Error()
  if(sets.value.length!==providers.length)error.value='一部の出典を読み込めませんでした。'
  const id=new URLSearchParams(location.search).get('system')
  if(id&&sets.value.some(s=>Object.hasOwn(s.data,id)))[first.value,second.value]=id.split('-')
  else if(id)missing.value=id
 }catch{error.value='データを取得できませんでした。再読み込みしてください。'}
})
async function load(event){
 const f=event.target.files[0],a=first.value,b=second.value
 if(!f)return
 error.value=''
 try{
  if(f.size>2e6)throw Error()
  const [h,...rows]=parseCsv(await f.text())
  const columns=['T_K','x_'+b,'dG_eV_atom','phase'].map(k=>h.indexOf(k))
  if(columns.includes(-1)||rows.length>20000)throw Error()
  const groups=new Map()
  for(const r of rows){
   const [t,x,g]=columns.slice(0,3).map(i=>numberValue(r[i]))
   const label=r[columns[3]].trim()
   if(!label||!(Number.isFinite(t)&&t>=0&&x>=0&&x<=1&&Number.isFinite(g)))throw Error()
   if(!groups.has(t))groups.set(t,[])
   groups.get(t).push([x,g,label,'',''])
  }
  if(groups.size>250)throw Error()
  for(const group of groups.values())convexHull(group)
  if(a!==first.value||b!==second.value)return
  custom.value={name:f.name,groups,temps:[...groups.keys()].sort((a,b)=>a-b)}
  temp.value=custom.value.temps[0];focus.value=null
 }catch{error.value='読み込めません。各温度の両端組成、列名、数値、件数を確認してください。';event.target.value=''}
}
const choices=computed(()=>sets.value.filter(s=>s.data[system.value]).map(s=>{
 const points=s.data[system.value].map(([x,...r])=>[first.value<second.value?x:1-x,...r])
 return {...s,count:points.length,hull:convexHull([[0,0,first.value,'',''],...points,[1,0,second.value,'','']])}
}))
const current=computed(()=>choices.value.find(s=>s.key===preferred.value)||choices.value[0])
const hull=computed(()=>custom.value?convexHull(custom.value.groups.get(temp.value)):current.value.hull)
const range=computed(()=>{
 const es=hull.value.rows.map(r=>r.e),a=Math.min(...es),b=Math.max(...es),m=Math.max(.01,(b-a)*.07)
 return [a-m,b+m]
})
const header=['system','source','T_K','component_B','x_B','phase','id','space_group','energy_eV_atom','above_hull_meV_atom','tie_line']
const rows=computed(()=>hull.value.rows.map(r=>[system.value,custom.value?.name||current.value.label+' · '+current.value.citation,temp.value,second.value,r.x,r.formula,r.id,r.sg,r.e,r.above*1000,r.products.map(p=>p[2]).join(' + ')]))
const exportData=()=>save('stability',header,rows.value)
</script>
<template>
 <p v-if="error" role="alert">{{error}}</p>
 <p v-if="missing" role="status">{{missing}} 系は未収録です。表示中の例は Fe–Si 系です。</p>
 <template v-if="keys.length">
 <div class="controls">
  <label>元素 1<select v-model="first" @change="update"><option v-for="e in symbols" :key="e">{{e}}</option></select></label>
  <label>元素 2<select v-model="second" @change="update"><option v-for="e in others" :key="e">{{e}}</option></select></label>
  <label v-if="custom">温度（K）<select v-model="temp" @change="focus=null"><option v-for="t in custom.temps" :key="t" :value="t">{{t}}</option></select></label>
  <label v-if="!custom" style="max-width:100%">計算データ<select :value="current.key" @change="preferred=$event.target.value;focus=null"><option v-for="s in choices" :value="s.key" :key="s.key">{{s.label}}</option></select></label>
  <button class="link" @click="exportData()">CSVを保存</button>
  <a class="link" href="/local">保存したCSVを前処理 →</a>
 </div>
 <p class="small" v-if="!custom&&current.key.startsWith('mp2026')">MP は Materials Project です。公開対象の相だけで凸包を再計算しました。競合相を除いた系では提供元の値と異なる場合があります。</p>
 <details><summary>形成自由エネルギーのCSVを使う</summary>
  <p>CSV の列名は T_K, x_{{second}}, dG_eV_atom, phase。選択系の各温度で純元素（モル分率 0 と 1）を含め、同じ基準の形成自由エネルギーを指定してください。最大2 MB、2万行、250温度です。</p>
  <input type="file" ref="file" accept=".csv" @change="load">
  <button class="link" v-if="custom" @click="update">収録データに戻す</button>
 </details>
 <div class="workspace">
  <section class="chart">
   <h3>{{first}}–{{second}}　{{temp}} K　{{custom?.name||current.label}}</h3>
   <Axes :x="[0,100]" :y="range" :xlabel="second+' のモル分率（%）'" :ylabel="(custom?'形成自由エネルギー':'形成エネルギー')+'（eV/atom）'" v-slot="{sx,sy}">
    <polyline :points="hull.vertices.map(p=>sx(100*p[0])+','+sy(p[1])).join(' ')" stroke="currentColor" fill="none" stroke-width="2"/>
    <circle v-for="(r,i) in hull.rows" :key="i" :cx="sx(r.x*100)" :cy="sy(r.e)" :r="focus===r?8:5" :class="r.above?'group-B':'group-D'" fill="var(--point)" @pointerenter="focus=r" @click="focus=r"><title>{{r.formula}} {{r.id}}</title></circle>
   </Axes>
   <p class="readout">{{focus?focus.formula+' '+focus.id+'　凸包から '+(focus.above*1000).toFixed(2)+' meV/atom':'点を選ぶと、凸包からのエネルギー差を確認できます。'}}</p>
  </section>
  <aside class="detail">
   <h3>凸包の頂点</h3>
   <template v-if="!custom">
    <p v-for="s in choices" :key="s.key"><b>{{s.label}}</b>　{{s.count}} 構造<br>{{s.hull.vertices.map(p=>p[2]).join(' → ')}}</p>
   </template>
   <p v-if="custom">{{hull.vertices.map(p=>p[2]).join(' → ')}}</p>
   <p>計算条件の異なる出典は別々に判定します。未収録相があると、安定性を過大評価する場合があります。</p>
   <a class="link" :href="'/phase?system='+system">CALPHADの収録状況を確認 →</a>
  </aside>
 </div>
 <div class="scrolltable"><table><thead><tr><th>相・組成</th><th>空間群</th><th>{{second}}（mol%）</th><th>eV/atom</th><th>凸包との差（meV/atom）</th><th>分解先</th><th>計算ID</th></tr></thead>
 <tbody><tr v-for="(r,i) in hull.rows" :key="i" @pointerenter="focus=r"><td>{{r.formula}}</td><td>{{r.sg||'—'}}</td><td>{{(r.x*100).toFixed(2)}}</td><td>{{r.e.toFixed(5)}}</td><td>{{(1000*r.above).toFixed(2)}}</td><td>{{r.above?r.products.map(p=>p[2]).join(' + '):'凸包上'}}</td><td><a v-if="r.id" :href="current.key.startsWith('mp')?'https://materialsproject.org/materials/'+r.id:'https://www.ctcms.nist.gov/~knc6/static/JARVIS-DFT/'+r.id+'.xml'">{{r.id}}</a></td></tr></tbody></table></div>
 </template>
</template>
