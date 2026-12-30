<script setup>
import {computed,ref,shallowRef,watch} from 'vue'
import {save} from './research.mjs'
import {line,num,unique} from './atlas.mjs'
import {inputTable,normalize,derivative,mix} from './measure.mjs'
import {analysisTable,bestPair,doi,edgeName,explained,peakEnergy,rankScans} from './xanes.mjs'
import SourceZip from './SourceZip.vue'
import MlLink from './MlLink.vue'
import Figure from './Figure.vue'
import References from './References.vue'

const {data}=defineProps({data:Array})
const order='Ti V Cr Mn Fe Co Ni Cu Zn Zr Nb Mo Cd Sn Ce W Pt Au'.split(' ')
const edges=unique(data.map(edgeName)).sort((a,b)=>order.indexOf(a.split(' ')[0])-order.indexOf(b.split(' ')[0]))
const edge=ref('Fe K'),mode=ref(0),file=ref(),own=shallowRef(),error=ref(''),scan=ref(0)
const a=ref('FeO'),b=ref('Magnet')
const rows=computed(()=>data.filter(r=>edgeName(r)===edge.value))
const names=computed(()=>unique(rows.value.map(r=>r[1])))
const label=k=>({Magnet:'Fe₃O₄',Hematita:'赤鉄鉱',Goet:'針鉄鉱',FeFoil:'Fe箔',MnFoil:'Mn箔'})[k]||k
const title=i=>label(rows.value[i][1])+(names.value.length===rows.value.length?'':' · '+(i+1))
const grid=computed(()=>rows.value[0][4].map((_,i)=>rows.value[0][3]+i*.5))
const target=computed(()=>rows.value[scan.value])
const pca=computed(()=>mode.value===2)
const local=computed(()=>own.value&&!pca.value)
const y=computed(()=>local.value?own.value:target.value[4])
const reference=k=>rows.value.find(r=>r[1]===k)
const result=computed(()=>mix(y.value,reference(a.value)[4],reference(b.value)[4]))
const ranked=computed(()=>rankScans(rows.value,y.value))
const closest=computed(()=>bestPair(rows.value,y.value,local.value?null:target.value[1]))
const peak=v=>peakEnergy(v,grid.value[0])
const cursor=ref(0)
watch(y,v=>cursor.value=peak(v),{immediate:true})
function inspect(e){
 cursor.value=Math.max(grid.value[0],Math.min(grid.value.at(-1),Math.round(e*2)/2))
}
const percent=x=>(100*x).toFixed(1)+'%'
const errorText=x=>x>0&&x<1e-5?x.toExponential(2):num(x)
const variance=computed(()=>explained(rows.value).map(percent))
const source=computed(()=>target.value[10]||'xanes')
const lines=computed(()=>{
 const fit=result.value?.fit
 const curve=(name,v,color)=>line(name,(mode.value===1?derivative(v):v).map((u,i)=>[grid.value[i],u]),color)
 if(mode.value===3)return fit?[curve('測定 − 合成',y.value.map((v,i)=>v-fit[i]),'D'),curve('0',fit.map(()=>0),'B')]:[]
 const traces=[curve(local.value?'手元の測定':title(scan.value),y.value,'D'),curve('A · '+label(a.value),reference(a.value)[4],'A'),curve('B · '+label(b.value),reference(b.value)[4],'B')]
 if(fit)traces.push(curve('合成',fit,'F'))
 return traces
})
function clear(){own.value=null;error.value='';if(file.value)file.value.value=''}
function choose(i){
 clear();scan.value=i
 const key=rows.value[i][1]
 if(a.value===key||b.value===key){
  if(a.value===key)a.value=names.value.find(k=>k!==key&&k!==b.value)
  if(b.value===key)b.value=names.value.find(k=>k!==key&&k!==a.value)
 }
}
watch(edge,()=>{
 choose(0)
 const defaults={'Fe K':['FeO','Magnet'],'Mn K':['MnO','MnO2']}
 ;[a.value,b.value]=defaults[edge.value]||names.value.slice(1,3)
},{flush:'sync'})
async function read(ev){
 const f=ev.target.files[0];if(!f)return
 try{
  if(f.size>3000000)throw Error('3 MB以内のCSVを選んでください。')
  const raw=await f.text()
  if(file.value?.files[0]!==f)return
  own.value=normalize(inputTable(raw,2),grid.value);error.value='';mode.value=0
 }catch(e){if(file.value?.files[0]===f){clear();error.value=e.message}}
}
function output(send=save){
 send(...analysisTable(rows.value,scan.value,own.value,reference(a.value),reference(b.value),pca.value))
}
function allScans(send=save){
 const r=rows.value
 send(source.value,['scan','sample','doi','edge_eV',...grid.value.map(e=>'mu_'+e)],
  r.map(row=>[row[2],row[1],doi(row),peak(row[4]),...row[4]]),
  edge.value+' · XANES · '+r.length+' normalized spectra. edge_eV is derived from the spectrum. Use PCA for exploration.',
  unique(r.map(doi)))
}
function transfer(send){
 allScans((key,header,values,note,refs)=>send(key,header,values,note,edge.value==='Mn K'?'mn':key,refs))
}
</script>
<template>
 <nav class="edges" aria-label="吸収端">
  <div v-for="kind in ['K','L₃']" :key="kind">
   <strong>{{kind}}<span>端</span></strong>
   <button v-for="k in edges.filter(s=>s.endsWith(' '+kind))" :key="k" :aria-pressed="edge===k" @click="edge=k">{{k.split(' ')[0]}}</button>
  </div>
 </nav>
 <div class="controls picks">
  <label>測定<select :value="local?-1:scan" @change="choose(Number($event.target.value))">
   <option v-if="local" disabled :value="-1">手元のCSV</option>
   <option v-for="(r,i) in rows" :value="i" :key="r[2]">{{title(i)}}</option>
  </select></label>
  <template v-if="!pca">
   <label>標準 A<select v-model="a"><option v-for="n in names" :value="n" :key="n">{{label(n)}}</option></select></label>
   <label>標準 B<select v-model="b"><option v-for="n in names" :value="n" :key="n">{{label(n)}}</option></select></label>
  </template>
  <div class="counts"><b>{{edge}}</b> · <span>測定数</span> {{rows.length}} / <span>全収録数</span> {{data.length}}</div>
 </div>
 <div class="workspace">
  <section class="chart">
   <div class="views">
    <button v-for="[id,text] in [[0,'規格化スペクトル'],[1,'一次微分'],[3,'残差'],[2,'主成分分析']]" :key="id" :aria-pressed="mode===id" @click="mode=id">{{text}}</button>
   </div>
   <Figure v-if="pca" :x="'PC1 ('+variance[0]+')'" :y="'PC2 ('+variance[1]+')'" :dots="rows.map((r,i)=>[r[6],r[7],i,'ABDFEGH'[names.indexOf(r[1])%7],title(i)])" :active="target.slice(6,8)" @choose="scan=$event"/>
   <Figure v-else-if="lines.length" x="エネルギー（eV）" :y="mode===1?'一次微分（eV⁻¹）':mode===3?'残差':'規格化吸収'" :lines="lines" :cursor="cursor" @inspect="inspect"/>
   <p v-else class="empty">異なる標準試料を選んでください。</p>
   <div class="probe" v-if="!pca&&lines.length">
    <input :key="edge" type="range" aria-label="読み取り位置（eV）" step="0.5" :min="grid[0]" :max="grid.at(-1)" v-model.number="cursor">
    <b>{{cursor.toFixed(1)}} eV</b>
    <span v-for="l in lines.filter(l=>l.title!=='0')" :key="l.title" :class="'group-'+l.color">{{l.title}} {{l.points[(cursor-grid[0])*2][1].toFixed(4)}}</span>
   </div>
   <div class="readout">
    <b>{{local?'手元のCSV':title(scan)}}</b>　<span>微分最大</span> {{peak(y)}} eV
    <span v-if="!pca">　ΔE (A) {{(peak(y)-peak(reference(a)[4])).toFixed(1)}} eV</span>
    <small v-if="!local">{{target[2]}} · <a :href="'https://doi.org/'+doi(target)">DOI {{doi(target)}}</a></small>
   </div>
   <p class="lab-note" v-if="pca">同じ吸収端の公開測定だけを用いた主成分分析です。軸の括弧内は寄与率です。点を選ぶと測定を確認できます。</p>
   <p class="lab-note" v-else>ΔE は測定と標準 A の一次微分が最大になるエネルギーの差です。試料間の校正ずれやノイズの影響を受けます。</p>
  </section>
  <aside class="detail">
   <template v-if="!pca">
    <h3>2成分の線形結合</h3>
    <template v-if="result">
     <dl><div><dt>A · {{label(a)}}</dt><dd>{{percent(result.f)}}</dd></div><div><dt>B · {{label(b)}}</dt><dd>{{percent(1-result.f)}}</dd></div><div><dt>RMSE</dt><dd>{{errorText(result.error)}}</dd></div></dl>
    </template>
    <p v-else>異なる標準試料を選んでください。</p>
    <button class="pair" v-if="closest" @click="a=closest.a;b=closest.b">
     <span>最小RMSEの組を選ぶ</span>
     <small>{{label(closest.a)}} + {{label(closest.b)}} · {{errorText(closest.error)}}</small>
    </button>
    <p class="small">各試料の先頭の測定を標準とし、自動探索では対象と同じ試料を除きます。重みは規格化スペクトルへの寄与で、組成や価数を直接示すものではありません。</p>
   </template>
   <template v-else>
    <h3>主成分得点</h3>
    <dl><div><dt>PC1</dt><dd>{{num(target[6])}}</dd></div><div><dt>PC2</dt><dd>{{num(target[7])}}</dd></div></dl>
    <button class="link" @click="choose(scan);mode=0">選んだ測定を表示</button>
   </template>
   <h3 class="local">手元の測定と比較</h3>
   <p class="small"><b>{{grid[0]}}–{{grid.at(-1)}} eV</b> <span>を含む昇順の2列CSV（見出し付き、エネルギー eV・吸収）を選んでください。処理は端末内で完結します。</span></p>
   <input type="file" ref="file" aria-label="手元のCSV" accept=".csv,text/csv" @change="read">
   <button v-if="own" class="link" @click="clear">測定を外す</button><p v-if="error" role="alert">{{error}}</p>
  </aside>
 </div>
 <div class="actions">
  <button class="export" @click="output()">CSVで保存</button><SourceZip :output="output"/>
  <MlLink v-if="!own" :output="transfer"/>
 </div>
 <section class="listing">
  <div class="row"><h3>同じ吸収端の測定一覧</h3><button class="link" @click="allScans()">全測定をCSVで保存</button></div>
  <p class="lab-note">規格化吸収のRMSEが小さい順です。差は各測定の微分最大エネルギーから比較対象の値を引いたものです。</p>
  <div class="scrolltable">
   <table><thead><tr><th>試料</th><th>微分最大 (eV)</th><th>差 (eV)</th><th>RMSE</th><th>出典</th></tr></thead>
   <tbody><tr v-for="r in ranked" :key="r.i" :class="{current:!local&&scan===r.i}">
    <td><button class="link" @click="choose(r.i)">{{title(r.i)}}</button></td><td>{{r.peak.toFixed(1)}}</td><td>{{r.delta.toFixed(1)}}</td><td>{{errorText(r.error)}}</td>
    <td><a :href="'https://doi.org/'+doi(rows[r.i])">{{doi(rows[r.i])}}</a></td>
   </tr></tbody></table>
  </div>
 </section>
 <p class="lab-note">0.5 eV間隔に線形補間し、両端各10点の平均を0と1に規格化しています。エネルギーの校正は事前に行ってください。</p>
 <References :entries="[source]" details/>
</template>
<style scoped>
.edges,.edges div,.views,.actions{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.edges{gap:12px 28px;margin:20px 0 10px}
.edges strong{width:48px;font-size:14px}
.edges button,.views button,.pair{border:1px solid var(--line);border-radius:7px;padding:7px 12px;font-size:14px;font-weight:600;min-height:38px}
.edges button{min-width:42px;padding:7px 9px}
.edges button:hover,.views button:hover,.pair{background:var(--wash);color:var(--accent-ink)}
button[aria-pressed=true],button[aria-pressed=true]:hover{color:var(--vp-button-brand-text);background:var(--vp-c-brand-1);border-color:transparent}
.controls.picks{margin:16px 0;padding:12px 0;align-items:center}
.counts{margin-left:auto;color:var(--muted);font-size:14px}
.counts b{color:var(--accent-ink)}
.pair small{display:block;font-weight:400;margin-top:2px}
.chart :deep(polyline.group-F){stroke-dasharray:7 4}
.readout{overflow-wrap:anywhere}
.probe{display:flex;flex-wrap:wrap;align-items:center;gap:5px 14px;font-variant-numeric:tabular-nums;font-size:13px}
.probe input{appearance:auto;width:100%;height:20px;padding:0;accent-color:var(--accent-ink);cursor:pointer}
.probe span{border-left:3px solid var(--point);padding-left:6px}
.readout small{display:block;font-size:13px;color:var(--muted)}
.detail .local{margin-top:20px}
.detail input{max-width:100%;height:auto;padding:8px;font-size:13px}
.actions{gap:12px;margin:18px 0 30px}
.listing table{width:100%;font-variant-numeric:tabular-nums}
.listing table td,.listing th{white-space:nowrap;text-align:right}
.listing table td:first-child,.listing th:first-child{text-align:left;min-width:100px}
.current{background:var(--wash)}
@media(max-width:639px){
 .chart :deep(svg){font-size:21px}
 .views button{flex:auto;font-size:13px;padding:7px 6px}
 .edges{gap:8px}
 .edges div{gap:4px}
 .edges button{min-width:38px}
 .controls.picks label{flex:1 1 26%}
 .counts{width:100%;text-align:right}
}
</style>
