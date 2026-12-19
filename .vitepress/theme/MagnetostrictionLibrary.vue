<script setup>
import {computed,ref} from 'vue'
import ProtocolFields from './ProtocolFields.vue'
import {protocolSummary,matchesProtocol,measurement,sampleForm,records,sources,firstFullText,properties,literatureTable} from './magnetostriction-data.mjs'
import {grouped,finite,validate,publicationCV} from './magnetostriction.mjs'
import {combinedFeatures} from './alloy-features.mjs'
import {save} from './research.mjs'
import MlLink from './MlLink.vue'
const props=defineProps({table:Object,number:Number})
defineEmits(['select'])
const form=defineModel('form'),protocol=defineModel('protocol')
const query=ref(''),target=ref(''),type=ref(''),family=ref(''),verified=ref(false)
const options=Object.keys(properties)
const title=k=>properties[k].join(' / ')
const types=[...new Set(records.map(r=>r.type))]
const families=[...new Set(records.map(r=>r.family))]
const link=r=>r.location||sources[r.ref-1][1]
const tensor=r=>r.tensor?Object.entries(r.tensor).map(([key,values])=>
 (key==='lambda_ppm'?'λ (ppm)':'b (MPa)')+'　'+Object.entries(values).map(([k,v])=>k+' = '+v).join('、')).join('　／　'):''
const matched=computed(()=>{
 const words=query.value.trim().normalize('NFKC').toLowerCase().split(/\s+/)
 return records.filter(r=>{
  if(!matchesProtocol(r,form.value,protocol.value))return false
  if(verified.value&&r.ref<firstFullText||type.value&&r.type!==type.value||family.value&&r.family!==family.value)return false
  if(target.value==='tensor'?!r.tensor:target.value&&!finite(r[target.value]))return false
  const elements=r.formula.replace(/[0-9.]/g,'')
  const s=[r.formula,elements,r.family,r.condition,sampleForm(r),measurement(r),r.specimen,r.method,r.doi,r.ref,r.locator,r.temp,...sources[r.ref-1]].join(' ').normalize('NFKC').toLowerCase()
  return words.every(w=>s.includes(w))
 })
})
const summary=computed(()=>protocolSummary(matched.value,target.value))
const visible=computed(()=>[...matched.value].sort((a,b)=>target.value&&target.value!=='tensor'?b[target.value]-a[target.value]:b.ref-a.ref))
const values=r=>options.filter(k=>k!==target.value&&finite(r[k])).map(k=>properties[k][0]+' '+r[k]+' '+properties[k][1]).join('　')
const eligible=computed(()=>matched.value.filter(r=>!r.matrixOnly&&!r.spontaneous))
const groups=computed(()=>target.value&&target.value!=='tensor'?grouped(eligible.value,target.value,props.table,true):[])
const canTrain=computed(()=>groups.value.length>=4&&new Set(groups.value.map(r=>r.y)).size>1&&type.value&&type.value!=='集録値'&&!target.value.startsWith('assumed'))
const validation=computed(()=>canTrain.value?validate(groups.value):null)
const bySource=computed(()=>canTrain.value?publicationCV(eligible.value,target.value,props.table,true,.5):null)
function transfer(send){
 const g=groups.value,features=combinedFeatures(g,props.table)
 send('magnetostriction',['formula',title(target.value),...features.header],g.map((r,i)=>[r.formula,r.y,...features.rows[i]]),
  title(target.value)+'・'+type.value+'・'+(form.value||'全形態')+'・'+(protocol.value||'全手法')+'。選択した文献値の組成別中央値。試料条件の差を含みます。','selected')
}
function download(){
 const {header,values}=literatureTable(visible.value)
 save('magnetostriction-library',header,values)
}
function clear(){form.value=protocol.value=target.value=query.value=type.value=family.value='';verified.value=false}
</script>
<template>
 <section class="library">
  <p><b>{{sources.length}} 資料　{{number}} 組成式　{{records.length}} 件</b>　同じ組成でも試料や計算条件ごとに表示します。母合金の式で示した添加材を含みます。</p>
  <div class="ms-line">
   <label>組成・著者・DOI<input v-model="query" type="search" placeholder="例　FeGa、Co2Fe、Nabiałek"></label>
   <label>物性<select v-model="target"><option value="">すべて</option><option v-for="k in options" :key="k" :value="k">{{title(k)}}</option><option value="tensor">非立方晶の λ・b 成分</option></select></label>
   <label>種別<select v-model="type"><option value="">すべて</option><option v-for="s in types" :key="s">{{s}}</option></select></label>
   <ProtocolFields v-model:form="form" v-model:protocol="protocol"/>
   <label>材料系<select v-model="family"><option value="">すべて</option><option v-for="s in families" :key="s">{{s}}</option></select></label>
  </div>
  <p class="lab-note">焼結体はバルクに含めます。形態・測定法は予測の学習対象にも適用します。磁化の測定法は各行の方法欄で確認してください。組成、温度や方位も異なるため、測定法だけで値の差は説明できません。</p>
  <div class="ms-line">
   <label class="toggle"><input type="checkbox" v-model="verified">今回本文を確認した追加資料のみ</label>
   <button class="link" @click="clear">条件を解除</button>
   <span role="status">{{visible.length}} 件・{{new Set(visible.map(r=>r.ref)).size}} 資料</span>
   <button class="export" :disabled="!visible.length" @click="download">絞り込み結果 CSV ↓</button>
   <a class="link" href="/data/magnetostriction.csv" download>全件 CSV ↓</a>
  </div>
  <p class="lab-note">物性と種別を選ぶと組成ごとの比較ができます。「予測」で組成と材料系を方向別予測に渡せます。<a href="#sources">出典一覧</a></p>
  <details v-if="summary.length">
   <summary>試料形態・測定法別の実験値　{{title(target)}}（{{summary.length}} 区分）</summary>
   <div class="scrolltable" tabindex="0" aria-label="実験条件ごとの分布">
    <table>
     <thead><tr><th>試料形態・磁歪測定法</th><th>資料数</th><th>件数</th><th>最小値</th><th>中央値</th><th>最大値</th></tr></thead>
     <tbody><tr v-for="g in summary" :key="g.label"><th>{{g.label}}</th><td>{{g.refs}}</td><td>{{g.n}}</td>
      <td v-for="k in ['min','median','max']" :key="k">{{Number(g[k].toPrecision(6))}}</td></tr></tbody>
    </table>
   </div>
   <p class="lab-note">検索結果の実験値を行ごとに集計します。同じ組成の複数条件、図からの概算、母合金のみ判明した試料を含む場合があります。磁化や弾性定数を選択した場合も、区分は磁歪・磁気弾性の測定法です。</p>
  </details>
  <div v-if="target&&target!=='tensor'" class="ms-result">
   <b>{{title(target)}}　解析対象 {{groups.length}} 組成</b>
   <template v-if="validation">
    <span>組成別の交差検証 MAE {{validation.mae.toFixed(2)}} {{properties[target][1]}}（学習平均 {{validation.naive.toFixed(2)}}）</span>
    <span v-if="bySource">文献別の交差検証 MAE {{bySource.mae.toFixed(2)}} {{properties[target][1]}}（学習平均 {{bySource.naive.toFixed(2)}}）</span>
    <span v-else>文献を除外すると学習用の組成が不足します。</span>
    <span v-if="groups.length<10||validation.mae>=validation.naive||!bySource||bySource.mae>=bySource.naive" class="ms-warn">標本が少ないか、平均値を上回る精度が確認できません。探索用です。</span>
    <MlLink :output="transfer"/>
   </template>
   <span v-else>学習には種別を一つ選び、値が異なる 4 組成以上が必要です。集録値と仮定値は対象外です。</span>
   <small>母合金のみの式と自発格子ひずみ換算を除き、組成ごとに中央値を使用します。測定条件の差を含みます。ここでの比較はガウスカーネル、幅 0.5、組成特徴量 22 個で固定です。文献別では評価組成を他文献からも除きます。</small>
  </div>
  <div v-if="visible.length" class="scrolltable" tabindex="0" aria-label="組成別の物性と文献">
   <table><thead><tr><th>組成式</th><th v-if="target&&target!=='tensor'">{{title(target)}}</th><th>出典・掲載箇所</th><th>物性値・成分</th><th>試料・条件</th><th>方法・換算</th></tr></thead>
    <tbody><tr v-for="(r,i) in visible" :key="i">
     <td><b>{{r.formula}}</b>{{r.matrixOnly?'（母合金）':r.compositionApprox?' ≈':''}}<br>{{r.family}}・{{r.type}}
      <button v-if="[r.l100,r.l111,r.b1,r.b2].some(finite)" class="link" @click="$emit('select',r)">予測 →</button></td>
     <td v-if="target&&target!=='tensor'">{{r.approx?'≈ ':''}}{{r[target]}}</td>
     <td><a :href="link(r)" :title="sources[r.ref-1][0]">[{{r.ref}}] {{r.locator}}</a><br><a v-if="r.doi" :href="'https://doi.org/'+r.doi">{{r.doi}}</a></td>
     <td>{{r.approx?'図の概算　':''}}{{values(r)}}{{tensor(r)}}</td>
     <td>{{[r.condition,r.specimen||sampleForm(r),finite(r.temp)?r.temp+' K':r.temp,r.field,r.growth?'成膜 '+r.growth:''].filter(Boolean).join('・')}}</td>
     <td>{{[r.method||measurement(r),r.conversion].filter(Boolean).join('・')||'—'}}</td>
    </tr></tbody>
   </table>
  </div>
  <p v-else>該当する資料がありません。</p>
  <details><summary>収録範囲・物性値の定義</summary>
   <p>2026年12月20日、Europe PMC で磁歪・磁気弾性、磁化、弾性定数に関する公開論文を検索し、重複を除いた <a href="/magnetostriction-screening.csv" download>280 報の本文・表を機械検索</a>しました。追加資料 [24]〜[53] は採用箇所を原表・本文と照合しました。[54] は MAELAS 2.0 の Table 3 です。[39]、[40] は集録表からの採用です。同じ値の再掲は独立測定を意味しません。</p>
   <p>空欄は未収録です。λs、縦磁歪、平行・垂直の差、方向別定数は別項目です。非立方晶では [54] の係数記号を保持し、立方晶の式を適用しません。B₁₁ は原報表記で B₁ から区別しています。磁気モーメントは原表の Total または式単位の値で、体積磁化には換算していません。</p>
  </details>
 </section>
</template>
<style scoped>
.library{margin-top:22px}
.library .scrolltable{overflow:auto;max-height:610px}
.library .scrolltable :is(th,td){white-space:normal;text-align:left;vertical-align:top;min-width:145px;line-height:1.65}
.library .scrolltable td:nth-last-child(3){min-width:280px}
.library .scrolltable th{position:sticky;top:0;z-index:1}
.library .scrolltable a{text-decoration:underline}
.library .scrolltable button{display:block}
.library .ms-line label:not(.toggle){display:grid;gap:5px}
</style>
