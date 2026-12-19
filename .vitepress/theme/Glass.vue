<script setup>
import MlLink from './MlLink.vue'
import {ref,computed,watch} from 'vue'
import {unique,glassMap,save} from './research.mjs'
const {data}=defineProps({data:Array})
const methods={meltspin:'液体急冷法（メルトスピニング）',sputtering:'スパッタリング法'}
const labels={AM:'非晶質',AC:'非晶質と結晶の混相',CR:'結晶'}
const colors={AM:'#21899a',AC:'#df8525',CR:'#b45b97'}
const method=ref('meltspin'),system=ref('B-Fe-Si'),type=ref(''),estimate=ref(false),info=ref('')
const valid=data.filter(r=>r[4]==='ok')
const systems=computed(()=>unique(valid.filter(r=>r[3]===method.value).map(r=>r[5])).sort())
watch(method,()=>{if(!systems.value.includes(system.value))system.value=systems.value[0]})
watch([method,system,type,estimate],()=>{info.value=''})
const elements=computed(()=>system.value.split('-'))
const train=computed(()=>valid.filter(r=>r[5]===system.value&&r[3]===method.value))
const points=computed(()=>train.value.filter(r=>!type.value||r[2]===type.value))
const predictions=computed(()=>glassMap(train.value))
const px=([a,b,c])=>55+b*5+c*2.5,py=([a,b,c])=>475-c*4.330127
const detail=r=>r[1]+'　'+labels[r[2]]+'　No. '+r[0]
const predictText=r=>elements.value.map((s,i)=>s+' '+r[i]).join(' / ')+' at.%　非晶質形成スコア '+r[3].toFixed(2)+'（'+r[4]+'近傍）'
const csvHeader=['experiment_id','formula','phase','method','composition_status','system','at_percent_1','at_percent_2','at_percent_3']
function output(rows){
 save('glass',csvHeader,rows.map(r=>[...r.slice(0,6),...Array.from({length:3},(_,i)=>r[6][i])]),'Bussei.jp / parsed composition, unnormalized; retained repeat measurements')
}
function predictionCsv(){
 save('glass',['system','method',...elements.value.map(e=>e+'_at_percent'),'predicted_AM_score','neighbors','radius_at_percent'],predictions.value.map(r=>[system.value,method.value,...r]),'Bussei.jp / kNN estimate, k>=5 at ties, max distance 12, excludes exact matches')
}
</script>
<template>
 <div class="controls">
  <label>作製法<select v-model="method"><option v-for="(label,k) in methods" :key="k" :value="k">{{label}}</option></select></label>
  <label>合金系<select v-model="system"><option v-for="s in systems" :key="s">{{s}}</option></select></label>
  <label>表示<select v-model="estimate"><option :value="false">実験結果</option><option :value="true">非晶質形成の推定</option></select></label>
  <label v-if="!estimate">生成相<select v-model="type"><option value="">すべて</option><option v-for="(label,k) in labels" :value="k" :key="k">{{label}}</option></select></label>
  <button class="export push" v-if="estimate" @click="predictionCsv" :disabled="!predictions.length">推定値をCSVで保存</button>
  <button class="export push" v-else @click="output(points)" :disabled="!points.length">実験結果をCSVで保存</button>
  <MlLink v-if="!estimate" name="glass" :rows="points" :disabled="!points.length"/>
 </div>
 <p v-if="estimate && !predictions.length" role="status">この条件では推定に必要な近傍の実験点が不足しています。
  <button class="link" @click="method='meltspin';system='B-Fe-Si';type=''">液体急冷法の B–Fe–Si 系で推定例を見る</button>
 </p>
 <p v-else-if="!estimate && !points.length" role="status">この条件に一致する測定例がありません。<button class="link" @click="type=''">すべての生成相を表示</button></p>
 <div class="workspace">
  <section class="chart">
   <div class="row"><h3>{{system}} 系　組成（at.%）</h3><strong>{{estimate?predictions.length+' 格子点':points.length+' 件'}}</strong></div>
   <svg viewBox="0 0 610 534" role="img" aria-label="三元組成図。各頂点で対応する元素が100原子パーセント">
    <path class="mesh" d="M55 475L555 475L305 42Z"/>
    <g v-for="p in [10,20,30,40,50,60,70,80,90]" :key="p">
     <path class="mesh" :d="'M'+(55+2.5*p)+' '+(475-4.33*p)+'h'+(500-5*p)+'M'+(55+5*p)+' 475l'+(-2.5*p)+' '+(-4.33*p)+'M'+(55+5*p)+' 475l'+(250-2.5*p)+' '+(-433+4.33*p)"/>
     <g v-if="p%20===0" text-anchor="middle"><text :x="55+5*p" y="504">{{p}}</text>
      <text :x="26+2.5*p" :y="482-4.33*p">{{100-p}}</text><text :x="584-2.5*p" :y="482-4.33*p">{{p}}</text></g>
    </g>
    <g font-weight="700" text-anchor="middle" font-size="23"><text x="55" y="519">{{elements[0]}}</text><text x="555" y="519">{{elements[1]}}</text><text x="305" y="25">{{elements[2]}}</text></g>
    <g v-if="estimate"><circle v-for="(r,j) in predictions" :key="j" class="plot-point" :cx="px(r)" :cy="py(r)" r="5.6" :fill="'hsl('+(35+150*r[3])+',65%,42%)'" @pointerenter="info=predictText(r)" @click="info=predictText(r)"><title>{{predictText(r)}}</title></circle></g>
    <g v-else><circle v-for="r in points" :key="r[0]" class="plot-point" :cx="px(r[6])" :cy="py(r[6])" r="5.6" :fill="colors[r[2]]" @pointerenter="info=detail(r)" @click="info=detail(r)"><title>{{detail(r)}}</title></circle></g>
   </svg>
   <p class="readout">{{info||(estimate?(predictions.length?'点に触れると組成と推定値を表示します。':'近傍に十分な実験データがありません。'):(points.length?'点に触れると組成式と生成相を表示します。':'選択した生成相の記録はありません。'))}}</p>
   <div v-if="estimate" class="legend">0 <span style="display:inline-block;width:55%;height:10px;background:linear-gradient(90deg,hsl(35,65%,42%),hsl(110,65%,42%),hsl(185,65%,42%))"/> 1　非晶質形成スコア</div>
   <div v-else class="legend"><span v-for="(name,k) in labels" :key="k" :style="{'--point':colors[k]}"><i/>{{name}}</span></div>
  </section>
  <aside class="detail">
   <h3>作製結果の内訳</h3>
   <dl><div v-for="(name,k) in labels" :key="k"><dt>{{name}}（{{k}}）</dt><dd>{{train.filter(r=>r[2]===k).length}} 件</dd></div></dl>
   <p>同じ組成の測定結果は図上で重なります。CSVには個別の記録を残しています。</p>
   <h4>推定値の読み方</h4>
   <p class="small">同じ合金系・作製法の全生成相を使い、2 at.% 刻みで組成を変えて計算します。各点で組成が異なる近傍5組成を選び、各組成で非晶質（AM）となった記録の割合を平均します。混相は AM に含めません。</p>
   <p class="small">三成分のユークリッド距離で第5近傍が 12 at.% 以内の点だけを表示し、同距離の組成も採用します。実験の成功確率としての校正はしていません。</p>
   <button class="secondary" @click="output(data)">全実験 7,191 件のCSV ↓</button>
   <p class="hint">組成の合計や元素数に疑義がある8件は印を付けて全件CSVに残し、図と推定から除きました。組成は規格化していません。</p>
  </aside>
 </div>
</template>
