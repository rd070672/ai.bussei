<script setup>
import MlLink from './MlLink.vue'
import {computed,ref,watch} from 'vue'
import Figure from './Figure.vue'
import {save} from './research.mjs'
import {line,num} from './atlas.mjs'
const {data}=defineProps({data:Array})
const views={
 e:['鉄損の周波数依存性（20 mT）','周波数（kHz）','鉄損（kW/m³）'],
 f:['鉄損の磁束密度依存性（100 kHz）','磁束密度（mT）','鉄損（kW/m³）'],
 c:['透磁率の周波数依存性','周波数（Hz）','実効透磁率'],
 d:['直流重畳特性','直流磁場（A/m）','透磁率の保持率'],
 b:['ヒステリシス曲線','印加磁場（Oe）','磁化（配布表の値）'],
 '2d':['界面の元素分布','距離（nm）','原子分率（at.%）'],
 trade:['透磁率と鉄損の比較','実効透磁率（10 kHz 付近）','鉄損（50 mT・100 kHz、kW/m³）']
}
const key=ref('e'),visible=ref([]),at=ref(0)
const nearest=(pts,v)=>pts.reduce((a,p)=>Math.abs(p[0]-v)<Math.abs(a[0]-v)?p:a)
const raw=computed(()=>key.value==='trade'?data.filter(r=>r[0]==='c').map(r=>{
 const mu=nearest(r[2],10000),loss=data.find(s=>s[0]==='f'&&s[1]===r[1])[2].find(p=>p[0]===50)
 return ['trade',r[1],[[mu[1],loss[1]]],mu[0]]
}):data.filter(r=>r[0]===key.value))
const names=computed(()=>raw.value.map(r=>r[1].split('@2wt.%').at(-1).trim().replace('FeSiBCCr','無被覆')))
const colors=['A','B','D','F']
const color=i=>key.value==='2d'?colors[i]:colors[['無被覆','TiO2','Fe3O4','CeO2'].indexOf(names.value[i])]
const last=computed(()=>Math.max(...raw.value.map(r=>r[2].length))-1)
watch(key,()=>{visible.value=[0,1,2,3];at.value=key.value==='c'?raw.value[0][2].indexOf(nearest(raw.value[0][2],10000)):0},{immediate:true})
const show=computed(()=>raw.value.map((r,i)=>line(names.value[i],r[2],color(i))).filter((_,i)=>visible.value.includes(i)))
const choice=computed(()=>key.value==='b'?at.value+1:raw.value[0][2][at.value][0])
function read(i){return key.value==='b'||key.value==='trade'?raw.value[i][2][at.value]:nearest(raw.value[i][2],choice.value)}
function output(){save('coatings',['figure','series',views[key.value][1],views[key.value][2],'mu_frequency_Hz'],visible.value.flatMap(i=>raw.value[i][2].map(p=>[key.value,raw.value[i][1],...p,raw.value[i][3]])),'Source data.xlsx / paired columns, trade uses nearest point to 10 kHz')}
</script>
<template>
 <div class="controls">
  <label>比較する特性<select v-model="key"><option v-for="(v,k) in views" :key="k" :value="k">{{v[0]}}</option></select></label>
  <button class="export push" @click="output" :disabled="!show.length">選択した系列をCSVで保存</button>
  <MlLink v-if="key==='e'&&show.length>=2" name="coatings" :rows="visible.map(i=>raw[i])"/>
 </div>
 <div class="checks"><label v-for="(n,i) in names" :key="n"><input type="checkbox" v-model="visible" :value="i">{{n}}</label></div>
 <div v-if="show.length" class="workspace">
  <section class="chart">
   <Figure :x="views[key][1]" :y="views[key][2]" :lines="key==='trade'?[]:show" :dots="visible.filter(i=>read(i)).map(i=>[...read(i),i,color(i),names[i]])"/>
   <p class="lab-note">FeSiBCCr の無被覆試料と酸化物を2 wt.% 添加した試料を比較します。周波数掃引と磁束密度掃引は別の測定系列です。</p>
  </section>
  <aside class="detail"><h3>{{views[key][0]}}</h3>
   <label v-if="key!=='trade'">{{key==='b'?'掃引点番号':views[key][1]}}　{{num(choice)}}<input type="range" v-model.number="at" min="0" :max="last"></label>
   <p>{{views[key][2]}}</p>
   <dl><div v-for="i in visible" :key="i"><dt :class="'group-'+color(i)"><i/>{{names[i]}}</dt><dd v-if="read(i)">{{key==='trade'?'μ = '+num(read(i)[0])+' ／ ':key==='b'?num(read(i)[0])+' Oe ／ ':''}}{{num(read(i)[1])}}</dd><dd v-else>測定なし</dd></div></dl>
   <p class="small" v-if="key==='trade'">各試料の10 kHzに最も近い実測点（{{num(raw[0][3])}} Hz）を採用。横軸と縦軸は異なる測定条件です。</p>
   <p class="small" v-if="key==='b'">測定順に表示します。同じ点番号でも磁場は試料ごとに異なります。無被覆は136点、被覆試料は各161点です。磁化の単位は配布表に明記されていません。</p>
   <p class="small" v-if="key==='c'">低周波側には負値などの外れ値が含まれます。原表のまま掲載しています。</p>
  </aside>
 </div><p v-else>系列を1つ以上選んでください。</p>
</template>
