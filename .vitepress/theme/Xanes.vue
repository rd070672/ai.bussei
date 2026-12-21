<script setup>
import SourceZip from './SourceZip.vue'
import MlLink from './MlLink.vue'
import {computed,ref,shallowRef,watch} from 'vue'
import {save} from './research.mjs'
import {line,num,unique} from './atlas.mjs'
import {inputTable,normalize,derivative,rmse,mix} from './measure.mjs'
import Figure from './Figure.vue'
const {data}=defineProps({data:Array})
const element=ref('Fe'),mode=ref(0),file=ref(),own=shallowRef(),error=ref(''),scan=ref(0),a=ref('FeO'),b=ref('Magnet')
const rows=computed(()=>data.filter(r=>r[0]===element.value))
const names=computed(()=>unique(rows.value.map(r=>r[1])))
const label=k=>({Magnet:'Fe₃O₄',Hematita:'赤鉄鉱',Goet:'針鉄鉱',FeFoil:'Fe箔',MnFoil:'Mn箔'})[k]||k
const grid=computed(()=>rows.value[0][4].map((_,i)=>rows.value[0][3]+i*.5))
const y=computed(()=>(mode.value!==2&&own.value)||rows.value[scan.value][4])
const reference=k=>rows.value.find(r=>r[1]===k)[4]
const result=computed(()=>mix(y.value,reference(a.value),reference(b.value)))
const similar=computed(()=>rows.value.map((r,i)=>[i,rmse(y.value,r[4])]).filter(([i])=>(mode.value!==2&&own.value)||i!==scan.value).sort((a,b)=>a[1]-b[1]).slice(0,4))
function peak(v){const d=derivative(v);return grid.value[d.indexOf(Math.max(...d))]}
const lines=computed(()=>[[own.value?'手元の測定':'選択した測定',y.value],[label(a.value),reference(a.value)],[label(b.value),reference(b.value)],...(result.value?[['合成',result.value.fit]]:[])].map(([k,v],j)=>line(k,(mode.value===1?derivative(v):v).map((u,i)=>[grid.value[i],u]),'DABF'[j])))
function clear(){own.value=null;error.value='';if(file.value)file.value.value=''}
watch(element,e=>{clear();scan.value=0;[a.value,b.value]=e==='Fe'?['FeO','Magnet']:['MnO','MnO2']})
async function read(ev){
 const f=ev.target.files[0];if(!f)return
 try{
  if(f.size>3000000)throw Error('3 MB以内のCSVを選んでください。')
  const raw=await f.text()
  if(file.value?.files[0]!==f)return
  own.value=normalize(inputTable(raw,2),grid.value);error.value='';mode.value=0
 }catch(e){clear();error.value=e.message}
}
function output(send=save){
 if(mode.value===2)return send('xanes',['scan','PC1','PC2'],rows.value.map(r=>[r[2],r[6],r[7]]),'PCA by edge')
 const aFile=rows.value.find(r=>r[1]===a.value)[2],bFile=rows.value.find(r=>r[1]===b.value)[2]
 const dy=derivative(y.value)
 const values=grid.value.map((v,i)=>[v,y.value[i],dy[i],reference(a.value)[i],reference(b.value)[i],result.value?.fit[i],result.value?.f])
 send('xanes',['energy_eV',own.value?'local_normalized':rows.value[scan.value][2],'dmu_dE','A_'+aFile,'B_'+bFile,'fit','weight_A'],values, own.value?'Source and license refer to standards A/B only. User measurement normalized locally, two-standard fit.':'Normalized, two-standard fit')
}
</script>
<template>
 <div class="controls">
  <label>吸収端<select v-model="element"><option value="Fe">Fe K端</option><option value="Mn">Mn K端</option></select></label>
  <label>表示<select v-model="mode"><option :value="0">規格化スペクトル</option><option :value="1">一次微分</option><option :value="2">標準試料の主成分分析</option></select></label>
  <label>測定<select v-model="scan" @change="clear"><option v-for="(r,i) in rows" :value="i" :key="r[2]">{{label(r[1])}} ・ {{i+1}}</option></select></label>
  <label v-for="(_,j) in [a,b]" :key="j">標準 {{j?'B':'A'}}<select :value="j?b:a" @change="j?b=$event.target.value:a=$event.target.value"><option v-for="n in names" :value="n" :key="n">{{label(n)}}</option></select></label>
  <button class="export push" @click="output()">CSVで保存</button><SourceZip :output="output" />
  <MlLink v-if="!own" :name="element==='Mn'?'mn':'xanes'" :rows="rows"/>
 </div>
 <div class="workspace">
  <section class="chart">
   <Figure v-if="mode!==2" x="エネルギー（eV）" :y="mode?'一次微分（eV⁻¹）':'規格化吸収'" :lines="lines"/>
   <Figure v-else x="第1主成分" y="第2主成分" :dots="rows.map((r,i)=>[r[6],r[7],i,'ABDFEGH'[names.indexOf(r[1])],label(r[1])])" :active="rows[scan].slice(6)" @choose="scan=$event;clear()"/>
   <div class="readout">{{own&&mode!==2?'手元のCSV':rows[scan][2]}}　微分最大 {{peak(mode===2?rows[scan][4]:y)}} eV</div>
   <p class="lab-note">同じ吸収端の測定を共通範囲に補間し、両端各10点の平均で規格化しています。エネルギーの校正は事前に行ってください。主成分分析には公開測定だけを使います。</p>
  </section>
  <aside class="detail">
   <h3>2成分の線形結合</h3>
   <template v-if="result"><dl><div><dt>A ・ {{label(a)}}</dt><dd>{{(100*result.f).toFixed(1)}}%</dd></div><div><dt>B ・ {{label(b)}}</dt><dd>{{(100-100*result.f).toFixed(1)}}%</dd></div><div><dt>RMSE</dt><dd>{{num(result.error)}}</dd></div></dl></template>
   <p v-else>異なる標準試料を選んでください。</p>
   <p class="small">係数は規格化したスペクトルの重みです。組成や価数の確定には標準試料の妥当性も検討してください。標準は各試料の先頭の有効測定です。</p>
   <h3>類似スペクトル</h3>
   <ul><li v-for="[i,d] in similar" :key="i"><button @click="clear();scan=i"><b>{{label(rows[i][1])}} ・ {{i+1}}</b><span>RMSE</span><span>{{num(d)}}</span></button></li></ul>
  </aside>
 </div>
 <h3>手元の測定と比較</h3>
 <p class="lab-note">見出し付き2列のCSV（エネルギー eV、吸収）。{{grid[0]}}〜{{grid.at(-1)}} eV を含む昇順のデータを使用します。処理はこの端末内で完結します。</p>
 <input type="file" ref="file" accept=".csv,text/csv" @change="read"><button v-if="own" class="link" @click="clear">測定を外す</button><p role="alert">{{error}}</p>
</template>
