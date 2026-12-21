<script setup>
import SourceZip from './SourceZip.vue'
import {computed,nextTick,onMounted,ref,shallowRef,reactive,watch} from 'vue'
import ProtocolFields from './ProtocolFields.vue'
import {matchesProtocol,measurement,sampleForm,records,sources,rights} from './magnetostriction-public.mjs'
import {convertedErrors,finite,grouped,describe,predict,validate,lambda} from './magnetostriction.mjs'
import {save} from './research.mjs'
import MagnetostrictionLibrary from './MagnetostrictionLibrary.vue'
import PropertyChart from './PropertyChart.vue'
import OrbitalResponse from './OrbitalResponse.vue'

const table=shallowRef(),failed=ref(false)
async function load(){
 failed.value=false
 try{
  const r=await fetch('/data/prop-elements.json')
  if(!r.ok)throw Error()
  const t=await r.json()
  if(t.names?.[20]!=='GSmagmom')throw Error()
  table.value=t
 }catch{failed.value=true}
}
onMounted(()=>{library.value=new URLSearchParams(location.search).get('view')!=='predict';load()})
const families=[...new Set(records.map(r=>r.family))]
const types=[...new Set(records.map(r=>r.type))]
const library=ref(true),kernelChoice=ref('auto')
const kernel=computed(()=>kernelChoice.value==='auto'?(key.value==='l100'?'rational':'gaussian'):kernelChoice.value)
const indirect=ref(false),axis=ref(100),method=ref('model'),width=ref(0.5)
const type=ref('第一原理計算'),family=ref(''),search=ref('')
const formula=ref('Fe83Al17'),structure=ref('bcc 系')
const manual=reactive({100:{b:-5.2,s:136},111:{b:-5.3,s:104}})
const state=computed(()=>manual[axis.value])
const is100=computed(()=>axis.value===100)
const L=computed(()=>is100.value?'λ₁₀₀':'λ₁₁₁'),B=computed(()=>is100.value?'B₁':'B₂')
const C=computed(()=>is100.value?'C₁₁ − C₁₂':'C₄₄')
const key=computed(()=>indirect.value?(is100.value?'b1':'b2'):(is100.value?'l100':'l111'))
const unit=computed(()=>indirect.value?'MPa':'ppm')
const label=computed(()=>indirect.value?B.value:L.value)
import FeatureRank from './FeatureRank.vue'
import MlLink from './MlLink.vue'
import DosMagnetism from './DosMagnetism.vue'
import {temperatureOK,composition,publicationCV} from './magnetostriction.mjs'
import {combinedFeatures} from './alloy-features.mjs'
const temperature=ref('normal'),exact=ref(false),extended=ref(true),form=ref(''),source=ref(''),includeSpontaneous=ref(false)
const protocol=ref('')
const displayTemp=r=>r.type!=='実験'?'—':r.temp===0?'約 0 K':finite(r.temp)?r.temp+' K':r.temp??'未確認'
const rows=computed(()=>records.filter(r=>[r.l100,r.l111,r.b1,r.b2].some(finite)&&(!type.value||type.value===r.type)&&(!family.value||r.family===family.value)
 &&temperatureOK(r,temperature.value)&&(!exact.value||!r.approx)&&matchesProtocol(r,form.value,protocol.value)
 &&(!source.value||r.ref===source.value)&&(includeSpontaneous.value||!r.spontaneous)))
const visible=computed(()=>rows.value.filter(r=>[r.formula,r.family,r.condition,r.type,r.method,r.field,r.specimen,r.growth,displayTemp(r),sources[r.ref-1][0]].join(' ').toLowerCase().includes(search.value.trim().toLowerCase())))
const groups=computed(()=>table.value?grouped(rows.value,key.value,table.value,extended.value):[])
const alt=computed(()=>validate(grouped(rows.value,key.value,table.value,!extended.value),width.value,kernel.value))
const bySource=computed(()=>publicationCV(rows.value,key.value,table.value,extended.value,width.value,kernel.value))
const features=computed(()=>combinedFeatures(groups.value,table.value))
const formulas=computed(()=>groups.value.map(g=>g.formula))
const values=computed(()=>groups.value.map(g=>g.y))
const targetName=computed(()=>({l100:'lambda100_ppm',l111:'lambda111_ppm',b1:'B1_MPa',b2:'B2_MPa'}[key.value]))
const header=computed(()=>['formula',targetName.value,...features.value.header])
const matrix=computed(()=>groups.value.map((g,i)=>[g.formula,g.y,...features.value.rows[i]]))
function transfer(send){
 send('magnetostriction',header.value,matrix.value,label.value+'（'+unit.value+'）・'+(type.value||'実験・計算を統合')+'・'+(family.value||'全材料系')+'・'+(form.value||'全形態')+'・'+(protocol.value||'全手法')+'。選択範囲の組成別中央値。Magpie 132 指標と追加 14 指標のうち変動のある列を解析します。','selected',modelRefs())
}
const modelRefs=()=>rows.value.filter(r=>finite(r[key.value])).map(r=>r.ref)
function exportFeatures(send=save){
 send('magnetostriction-features',[...header.value,'reference_urls'],matrix.value.map((row,i)=>[...row,[...new Set(rows.value.filter(r=>groups.value[i].formulas.has(r.formula)&&finite(r[key.value])).map(r=>sources[r.ref-1][1]))].join(' ')]),'Composition descriptors or validation by composition',modelRefs())
}
function allRows(){
 type.value='';family.value='';search.value='';form.value=protocol.value='';source.value='';temperature.value='all';exact.value=false;includeSpontaneous.value=true
}
function reset(){
 allRows();kernelChoice.value='auto';type.value='第一原理計算';includeSpontaneous.value=false;temperature.value='normal'
}
function sourceCsv(send=save){
 send('magnetostriction-source-cv',['ref','url','formula','n_train','target','kernel','value','predicted','training_mean'],bySource.value.tests.map(r=>[r.ref,sources[r.ref-1][1],r.formula,r.train,targetName.value,kernel.value,r.value,r.y,r.baseline]),'Validation by publication',modelRefs())
}
const q=computed(()=>{
 if(!table.value)return null
 const d=describe(formula.value.trim(),table.value,extended.value)
 return d?{...d,family:structure.value}:null
})
const estimate=computed(()=>predict(groups.value,q.value,width.value,kernel.value))
const holdout=computed(()=>validate(groups.value,width.value,kernel.value))
const converted=computed(()=>indirect.value?convertedErrors(rows.value,groups.value,holdout.value,axis.value):null)
const known=computed(()=>groups.value.find(r=>r.key===q.value?.key))
const model=computed(()=>!indirect.value||method.value==='model')
const inputB=computed(()=>model.value?estimate.value?.value:state.value.b)
const result=computed(()=>indirect.value?lambda(axis.value,inputB.value,state.value.s):estimate.value?.value)
const samples=computed(()=>records.filter(r=>matchesProtocol(r,form.value,protocol.value)&&finite(r[is100.value?'b1':'b2'])&&finite(r[is100.value?'diff':'c44'])))
const sample=ref('')
function applySample(){
 const r=samples.value[Number(sample.value)]
 if(!r||sample.value==='')return
 formula.value=r.formula;structure.value=r.family
 state.value.b=r[is100.value?'b1':'b2']
 state.value.s=r[is100.value?'diff':'c44']
 type.value=r.type;family.value=''
}
watch([axis,method,indirect,form,protocol],()=>{
 sample.value=''
 if(indirect.value&&method.value==='model'){
  const matching=samples.value.filter(a=>a.formula===formula.value.trim()&&a.type===type.value)
  state.value.s=matching.length===1?matching[0][is100.value?'diff':'c44']:''
  if(matching.length===1)sample.value=String(samples.value.indexOf(matching[0]))
 }
 if(method.value==='manual'){
  state.value.b=is100.value?-17:10.9
  state.value.s=is100.value?56:122
 }
})
async function fromLibrary(r){
 library.value=false
 const selected=[form.value,protocol.value]
 reset()
 form.value=selected[0];protocol.value=selected[1]
 type.value=r.type
 temperature.value='all'
 includeSpontaneous.value=!!r.spontaneous
 indirect.value=!finite(r.l100)&&!finite(r.l111)&&(finite(r.b1)||finite(r.b2))
 const use111=indirect.value?!finite(r.b1):!finite(r.l100)
 axis.value=use111?111:100
 method.value='model'
 await nextTick()
 example(r)
}
function example(r){
 if(indirect.value&&method.value==='orbital'){method.value='model';type.value=r.type}
 formula.value=r.formula;structure.value=r.family
 if(indirect.value){
  const s=r[is100.value?'diff':'c44']
  state.value.s=s??''
  if(method.value==='manual')state.value.b=r[is100.value?'b1':'b2']??''
  sample.value=''
 }
 document.getElementById('ms-input')?.scrollIntoView({block:'start'})
}
const fmt=(x,n=2)=>finite(x)?Number(x.toFixed(n)).toLocaleString('ja-JP',{maximumFractionDigits:n}):'—'
const number=computed(()=>table.value?new Set(records.map(r=>composition(r.formula,table.value).key)).size:0)
function download(send=save){
 send('magnetostriction',['formula','family','type','condition','method','specimen','sample_form','magnetostriction_method','temperature','field','growth','figure_estimate','approx_composition','original_3lambda_over_2_ppm','conversion','location','lambda100_ppm','lambda111_ppm','B1_MPa','B2_MPa','C11_GPa','C12_GPa','C44_GPa','C11_minus_C12_GPa','citation','url'],
  visible.value.map(r=>[r.formula,r.family,r.type,r.condition,r.method,r.specimen,sampleForm(r),measurement(r),displayTemp(r),r.field,r.growth,+r.approx,+r.compositionApprox,r.raw,r.conversion,r.locator,r.l100,r.l111,r.b1,r.b2,r.c11,r.c12,r.c44,r.diff,...sources[r.ref-1]]),'Directional coefficients',visible.value.map(r=>r.ref))
}
function cvCsv(send=save){
 send('magnetostriction-cv',['formula','family','target','unit','reference','out_of_fold','data_type','width','kernel','references'],
 groups.value.map((g,i)=>[g.formula,g.family,key.value,unit.value,g.y,holdout.value.y[i],type.value||'全種',width.value,kernel.value,
  [...new Set(rows.value.filter(r=>g.formulas.has(r.formula)&&finite(r[key.value])).map(r=>sources[r.ref-1][1]))].join(' ')]),'Composition descriptors or validation by composition',modelRefs())
}
</script>
<template>
<div class="ms">
 <div class="ms-tabs" role="group" aria-label="磁歪のデータと予測">
  <button :aria-pressed="library" @click="library=true">文献データベース</button>
  <button :aria-pressed="!library&&!indirect" @click="library=false;indirect=false">組成から直接予測</button>
  <button :aria-pressed="!library&&indirect" @click="library=false;indirect=true">磁気弾性から間接予測</button>
 </div>
 <p v-if="failed" role="alert">元素データを取得できませんでした。<button class="link" @click="load">再試行</button></p>
 <p v-else-if="!table" role="status">元素データを読み込んでいます…</p>
 <template v-else>
  <MagnetostrictionLibrary v-if="library" v-model:form="form" v-model:protocol="protocol" :table="table" :number="number" @select="fromLibrary"/>
  <template v-else>
  <div id="ms-input" class="ms-line">
   <div class="ms-switch" role="group" aria-label="結晶方位">
    <button v-for="a in [100,111]" :key="a" :aria-pressed="axis===a" @click="axis=a">{{a===100?'λ₁₀₀':'λ₁₁₁'}}</button>
   </div>
   <label v-if="indirect">磁気弾性定数の求め方
    <select v-model="method" aria-label="磁気弾性定数の求め方">
     <option value="model">組成から {{B}} を予測</option><option value="orbital">電子状態から推定</option><option value="manual">文献値・手入力で換算</option>
    </select>
   </label>
   <span v-else>組成と構造が近い材料から、方向別の磁歪定数を推定します。</span>
  </div>
  <div v-if="indirect" class="ms-eq">
   <b>{{is100?'λ₁₀₀ = −2B₁ / [3(C₁₁ − C₁₂)]':'λ₁₁₁ = −B₂ / (3C₄₄)'}}</b>
   <span>立方晶・微小ひずみ・応力ゼロ。式では B と C の単位をそろえます。<a href="#ms-ref-2">[2]</a> <a href="#ms-ref-3">[3]</a></span>
  </div>
  <details class="ms-filter">
   <summary>文献と学習の条件　{{form||"全形態"}}・{{protocol||"全手法"}}　{{rows.length}} 件中 {{label}} は {{rows.filter(r=>finite(r[key])).length}} 件・{{groups.length}} 組成</summary>
   <div class="ms-line">
    <label>カーネル<select v-model="kernelChoice"><option value="auto">標準（λ₁₀₀ は有理二次）</option><option value="gaussian">ガウス</option><option value="rational">有理二次</option></select></label>
    <label>測定温度<select v-model="temperature">
     <option value="normal">250 K 以上・室温・温度不明</option><option value="rt">室温明記・280〜320 K</option><option value="low">250 K 未満</option><option value="all">全温度</option>
    </select></label>
    <ProtocolFields v-model:form="form" v-model:protocol="protocol"/>
    <label class="ms-source">出典<select v-model="source"><option value="">すべて</option><option v-for="([title],i) in sources" :key="i" :hidden="!rights[i].count" :disabled="!rights[i].count" :value="i+1">[{{i+1}}] {{title}}</option></select></label>
   </div>
   <div class="ms-line">
    <label class="toggle"><input type="checkbox" v-model="exact">図の読取値を除外</label>
    <label class="toggle"><input type="checkbox" v-model="includeSpontaneous">自発格子ひずみからの換算を含む</label>
    <button class="link" @click="reset">初期条件に戻す</button>
   </div>
   <p>形態・測定法は学習データの絞り込みに使用し、説明変数には含めません。温度の指定は実験値だけに適用します。出典を変えても種別・材料系の条件を保ちます。方向別の文献を確認するには、下の表で「方向別の全件を表示」を選んでください。</p>
  </details>
  <p v-if="model" class="lab-note">{{type||'実験・計算の混合'}}　{{type&&type!=='実験'?'':({normal:'250 K 未満を除外（温度不明を含む）',rt:'室温明記・280〜320 K',low:'250 K 未満',all:'全温度'})[temperature]}}　{{exact?'本文・表のみ':'図の概算を含む'}}。同じ組成の複数条件は中央値を使います。</p>
  <p v-if="includeSpontaneous&&rows.some(r=>r.spontaneous)" class="ms-warn">自発格子ひずみからの換算値を含めています。定義の違いに注意してください。</p>
  <OrbitalResponse v-show="indirect&&method==='orbital'" :axis="axis" :table="table"/>
  <div v-if="!indirect||method!=='orbital'" class="ms-grid">
   <section>
    <h2>{{model?'予測する材料':'磁気弾性定数と弾性定数'}}</h2>
    <label v-if="indirect" class="ms-wide">文献から条件を入力
     <select v-model="sample" @change="applySample" aria-label="文献から条件を入力">
      <option value="">材料を選ぶ</option>
      <option v-for="(r,i) in samples" :key="i" :value="String(i)">{{r.formula}}　{{r.type}}・{{r.condition}} [{{r.ref}}]</option>
     </select>
    </label>
    <div class="ms-fields">
     <template v-if="model">
      <label>組成式<input v-model="formula" maxlength="96" autocomplete="off" placeholder="Fe83Al17" @input="sample='';if(indirect)state.s=''"></label>
      <label>構造・材料系<select v-model="structure" @change="sample='';if(indirect)state.s=''" aria-label="構造・材料系"><option v-for="f in families" :key="f">{{f}}</option></select></label>
      <label>学習データ<select v-model="type" @change="sample='';if(indirect)state.s=''" aria-label="学習データ"><option value="">全種を統合</option><option v-for="t in types" :key="t">{{t}}</option></select></label>
      <label>学習する材料系<select v-model="family" aria-label="学習する材料系"><option value="">すべて</option><option v-for="f in families" :key="f">{{f}}</option></select></label>
     </template>
     <label v-else>{{B}}（MPa）<input v-model.number="state.b" type="number" step="any" @input="sample=''"></label>
     <label v-if="indirect">{{C}}（GPa）<input v-model.number="state.s" aria-label="弾性定数 GPa" type="number" min="0" step="any" @input="sample=''"></label>
     <label v-if="model">組成の特徴量<select v-model="extended"><option :value="false">基本 8 指標</option><option :value="true">基本 ＋ 追加 14 指標</option></select></label>
     <label v-if="model">カーネル幅<select v-model.number="width"><option v-for="w in [0.25,0.5,1]" :key="w" :value="w">{{w}}</option></select></label>
    </div>
    <p class="lab-note" v-if="model">例　Fe70Co30、Co2MnSi、NiFe2O4。括弧を使わず、原子比で入力してください。{{indirect?'弾性定数は予測対象と同じ相・温度の値を指定します。':''}}</p>
    <div class="ms-result" aria-live="polite">
     <b>{{L}} {{model?'予測値':'換算値'}}{{model&&estimate&&(estimate.outside||groups.length<10||holdout?.r2<0)?'（参考値）':''}}</b>
     <strong>{{fmt(result)}} <small>ppm</small></strong>
     <span v-if="indirect">{{B}} {{model?'予測':'入力'}}　{{fmt(inputB)}} MPa</span>
     <span v-if="model&&known">同一組成の文献中央値　{{fmt(known.y)}} {{unit}}（学習から除外）</span>
     <span v-if="model&&estimate">学習 {{estimate.n}} 組成　近い組成　{{estimate.near.map(r=>r.formula).join('、')}}</span>
    </div>
    <p class="ms-warn" v-if="model&&!q">元素記号と正の原子比を確認してください。</p>
    <p class="ms-warn" v-else-if="model&&!estimate">対象組成を除いて 3 組成以上が必要です。材料系かデータ種別を広げてください。</p>
    <p class="ms-warn" v-else-if="model&&estimate.outside">学習範囲外の可能性があります。{{estimate.unseen.length?'未学習の元素　'+estimate.unseen.join('、'):'同じ材料系または近い組成のデータが不足しています。'}}</p>
    <p v-if="indirect&&(!finite(state.s)||state.s<=0||(!model&&!finite(inputB)))" class="ms-warn">磁気弾性定数と正の弾性定数を入力してください。</p>
    <p v-if="indirect" class="lab-note">手入力モードの初期値　Fe の第一原理計算値 <a href="#ms-ref-3">[3]</a>。正の B は負の λ に対応します。</p>
   </section>
   <section v-if="model">
    <div class="row"><h2>組成ごとの交差検証</h2><button class="link" v-if="holdout" @click="cvCsv()">検証 CSV ↓</button><SourceZip :output="cvCsv" v-if="holdout"/></div>
    <template v-if="holdout">
     <p class="ms-stats">{{groups.length}} 組成　MAE <b>{{fmt(holdout.mae)}} {{unit}}</b>　R² <b>{{fmt(holdout.r2)}}</b>　r {{fmt(holdout.r)}}</p>
     <p class="ms-warn" v-if="holdout.r2<0||holdout.mae>=holdout.naive||groups.length<10">検証組成が少ないか、平均値による推定を十分に上回っていません。定量予測には使えません。</p>
     <PropertyChart diagonal :x="holdout.reference" :y="holdout.y" :groups="groups.map(g=>g.family)"
      :xlabel="'文献値 '+label+' ('+unit+')'" :ylabel="'予測値 '+label+' ('+unit+')'" v-slot="{index:i}">
      <b>{{groups[i]?.formula}}</b>　文献値 {{fmt(holdout.reference[i])}}　予測値 {{fmt(holdout.y[i])}} {{unit}}
     </PropertyChart>
     <p class="lab-note">各組成を一度ずつ除外し、残りから予測。学習平均による MAE は {{fmt(holdout.naive)}} {{unit}}。破線は予測値と文献値が一致する位置です。MAE は絶対誤差の平均です。</p>
     <details>
      <summary>特徴量と検証方法を比べる</summary>
      <p>同じ組成分割での MAE（{{unit}}）　基本 8 指標 {{fmt(extended?alt?.mae:holdout.mae)}}　追加後 22 指標 {{fmt(extended?holdout.mae:alt?.mae)}}</p>
      <p v-if="bySource">出典を丸ごと除外した場合の MAE　<b>{{fmt(bySource.mae)}} {{unit}}</b>（{{bySource.tests.length}} 組成・出典の組）。学習平均では {{fmt(bySource.naive)}} {{unit}}。同じ組成は他の出典からも除外しています。別の総説が同じ測定を再掲している可能性は残ります。 <button class="link" @click="sourceCsv()">出典別検証 CSV ↓</button><SourceZip :output="sourceCsv" v-if="bySource"/></p>
      <p v-else>出典を除外した後に学習用の 3 組成が残りません。</p>
     </details>
     <p v-if="converted" class="lab-note"><b>換算後の {{L}} の MAE　{{fmt(converted.mae)}} ppm</b>（{{converted.pairs.length}} 組成・{{converted.n}} 件）。B・λ・弾性定数がそろう条件で、組成を除外して予測した B と各文献の弾性定数から計算しました。複数条件の絶対誤差は組成内で平均してから組成間で平均します。直接予測とは評価対象が異なります。</p>
     <p v-else-if="indirect" class="lab-note">弾性定数と λ がそろう文献値がないため、換算後の検証はできません。</p>
    </template>
    <p v-else class="lab-note">{{groups.length}} 組成。交差検証には 4 組成以上が必要です。</p>
   </section>
   <section v-else>
    <h2>弾性定数が変わると</h2>
    <p class="lab-note">{{B}} を一定に保ち、{{C}} を入力値の 0.5〜1.5 倍に変えて比較します。弾性定数が半分になると |{{L}}| は 2 倍です。</p>
    <table v-if="finite(result)"><thead><tr><th>{{C}}（GPa）</th><th>{{L}}（ppm）</th></tr></thead>
     <tbody><tr v-for="v in [0.5,0.75,1,1.25,1.5]" :key="v"><td>{{fmt(state.s*v)}}</td><td>{{fmt(result/v)}}</td></tr></tbody>
    </table>
    <p class="lab-note">報告値との小さな差は丸めや評価条件でも生じます。多結晶の平均磁歪 λs とは区別してください。</p>
   </section>
  </div>
  <details v-if="model">
   <summary>学習方法と解釈の注意点</summary>
   <p>元素分率、材料系、<a href="https://hackingmaterials.lbl.gov/matminer/">matminer</a> の Magpie 元素表から得た原子番号・共有結合半径・電気陰性度・d、f、全価電子数・原子体積・磁気モーメントの組成平均を使い、{{kernel==='rational'?'有理二次':'ガウス'}}カーネルリッジ回帰で予測します（正則化 0.05）。標準設定は既存データの交差検証を参考に選びました。表示値は独立な外部試験の成績ではありません。拡張時は<a href="/descriptors">質量分散、3d 電子数、異種対確率など 14 指標</a>も使います。元素単体の磁気モーメントは合金の実測値とは異なります。</p>
   <p>原子比が同じデータは 1 組成とし、選択範囲の中央値を学習します。温度、配列、基板拘束、計算手法の差はモデルに含みません。異なる材料系の桁違いの値が R² を押し上げる場合があり、系列内の傾向や因果関係は保証されません。全種を統合すると実験と計算が混在します。</p>
   <p>収録 B には文献中で λ と弾性定数から換算された値を含みます。間接予測の学習には λ を入力しません。確度の判断には同じ結晶相・温度の独立測定が必要です。</p>
  </details>
  <DosMagnetism v-if="indirect" :table="table"/>
  <details v-if="model&&groups.length>=4">
   <summary>{{label}} と組成特徴量の相関　{{groups.length}} 組成</summary>
   <p>交差検証とは独立に、選択範囲全体の中央値と <a href="/descriptors">Magpie 132 列・追加 14 列</a>を比較します。順位による予測モデルの自動選択は行いません。</p>
   <FeatureRank archive-key="magnetostriction-correlations" :source-refs="modelRefs()" :data="features" :target="label+' ('+unit+')'" :y="values" :groups="groups.map(g=>g.family)" :formulas="formulas"/>
   <div class="ms-line"><button class="export" @click="exportFeatures()">特徴量と出典 CSV ↓</button><SourceZip :output="exportFeatures" :disabled="!groups.length"/><MlLink :output="transfer"/></div>
  </details>
  <section class="ms-data">
   <div class="row"><h2>磁歪・磁気弾性の文献値</h2><button class="export" :disabled="!visible.length" @click="download()">文献値 CSV ↓</button><SourceZip :output="download" :disabled="!visible.length"/></div>
   <p class="lab-note">{{sources.length}} 資料・全 {{number}} 組成式・{{records.length}} 件（実験 {{records.filter(r=>r.type==='実験').length}} 件、計算 {{records.filter(r=>r.type!=='実験').length}} 件）。このうち図の概算は {{records.filter(r=>r.approx).length}} 件です。実験と計算、原子配列の違いを行ごとに区別しています。この表は立方晶の方向別定数を含む行が対象です。表の組成式を選ぶと入力欄に反映します。</p>
   <div class="ms-line">
    <label v-if="!model">種別<select v-model="type"><option value="">すべて</option><option v-for="t in types" :key="t">{{t}}</option></select></label>
    <label v-if="!model">材料系<select v-model="family"><option value="">すべて</option><option v-for="f in families" :key="f">{{f}}</option></select></label>
    <input type="search" v-model="search" aria-label="文献値を検索" placeholder="表を検索　例　Fe、薄膜">
    <span>{{visible.length}} 件　{{type||'全種'}}・{{family||'全材料系'}}</span>
    <button class="link" @click="allRows">方向別の全件を表示</button>
   </div>
   <div class="scrolltable" tabindex="0" aria-label="文献値一覧">
    <table><thead><tr><th>組成式</th><th>λ₁₀₀</th><th>λ₁₁₁</th><th>B₁</th><th>B₂</th><th>C₁₁ − C₁₂</th><th>C₄₄</th><th>出典</th><th>数値の由来</th><th>測定温度</th><th>方法</th><th>磁場</th><th>試料</th><th>成膜温度</th><th>材料系・種別・条件</th></tr></thead>
     <tbody><tr v-for="(r,i) in visible" :key="i">
      <td><button class="link" @click="example(r)">{{r.formula}}{{r.compositionApprox?' ≈':''}}</button></td>
      <td v-for="k in ['l100','l111','b1','b2','diff','c44']" :key="k" :class="{chosen:k===key&&model}">{{r.approx&&finite(r[k])?'≈ ':''}}{{fmt(r[k])}}</td>
      <td><a :href="sources[r.ref-1][1]" :title="sources[r.ref-1][0]">[{{r.ref}}]</a></td>
      <td :title="r.locator">{{r.approx?'図の概算':'記載値'}} {{r.locator===sources[r.ref-1][0]?'':r.locator}}</td><td>{{displayTemp(r)}}</td><td>{{r.method||'—'}}</td><td>{{r.field||'—'}}</td><td>{{r.specimen||'—'}}</td><td>{{r.growth||'—'}}</td>
      <td>{{r.family}}・{{r.type}}・{{r.condition}}</td>
     </tr></tbody>
    </table>
   </div>
   <p v-if="!visible.length">該当する文献値がありません。</p>
   <p class="lab-note">λ は ppm、B は MPa、C は GPa。— は未収録。立方晶の λ₀₀₁ は λ₁₀₀ と等価です。≈ は図からの概算で、組成にも丸めを含む場合があります。表内の検索は学習に影響しません。</p>
   <p class="lab-note">成膜温度は測定温度とは別です。磁場は報告された印加条件で、飽和の保証はありません。図の重なった点や読み分けられない符号は除外しました。上の相関欄から現在の対象を機械学習に渡せます。</p>
   <a href="/ml?data=magnetostriction&amp;method=pca">第一原理計算による λ₁₀₀ と組成記述子を主成分分析で調べる →</a>
  </section>
  </template>
  <section id="sources" class="ms-refs">
   <h2>出典・理論</h2>
   <p>番号は調査した資料に対応します。原著、集録表、学会要旨を含みます。資料数は検索件数や独立測定数とは異なります。</p>
   <details><summary>採否の判断と保留例</summary>
   <p>立方晶の方向別予測では、原表・本文を優先しました。多結晶の λs、方向不明の長さ変化、符号を確定できない値は除外しました。磁場が不足する [6] の高 B 組成と [20] の 500 nm 膜は収録していません。</p>
   <p><a href="https://meetings-archive.aps.org/smt/2025/mar-j52/3/">APS のハイスループット研究</a>は要旨だけでは組成別数値を確認できず保留。[2] の Ref. 34 と<a href="https://doi.org/10.1063/1.1708305">原著の要旨</a>で値に差があり、公開データには含めていません。[12] の Fe₉₃․₇₅Ga₆․₂₅ は図 2 の λ₁₁₁ と図 3 の B₂、C₄₄ からの換算値に約 5 ppm のずれがあるため、B₂ の採用を保留しました。同じ値を再掲した総説を独立試料として解釈しないでください。</p>
   </details>
   <p v-for="([citation,url],i) in sources" :key="url" :id="'ms-ref-'+(i+1)">[{{i+1}}] <a :href="url">{{citation}}</a>
    <template v-if="rights[i].count"> · <a :href="rights[i].license">{{rights[i].license.includes('zero')?'CC0':rights[i].license.includes('/3.0/')?'CC BY 3.0':'CC BY 4.0'}}</a> · {{rights[i].count}} 件</template>
    <span v-else> · 書誌情報のみ</span></p>
   <p>[7] の原著　<a href="https://doi.org/10.1143/JPSJ.22.1201">Magnetostriction Constants of Rare Earth Iron Garnets, J. Phys. Soc. Jpn. 22, 1201 (1967).</a></p>
   <p id="ms-bruno">[理論 1] <a href="https://doi.org/10.1103/PhysRevB.39.865">P. Bruno, Phys. Rev. B 39, 865 (1989).</a></p>
   <p id="ms-miura">[理論 2] <a href="https://doi.org/10.1088/1361-648X/ac943f">Y. Miura & J. Okabayashi, J. Phys. Condens. Matter 34, 473001 (2022).</a></p>
  </section>
 </template>
</div>
</template>
<style>
.lab-magnetostriction .ms{overflow-wrap:anywhere}
.ms .ms-tabs,.ms .ms-line,.ms .ms-switch{display:flex;align-items:center;flex-wrap:wrap;gap:12px 22px}
.ms .ms-tabs{border-bottom:1px solid var(--line);margin-top:16px;gap:0 24px}
.ms-tabs button{font-size:17px;font-weight:650;color:var(--muted);padding:12px 0;border-bottom:3px solid transparent}
.ms-tabs button[aria-pressed=true]{border-color:currentColor;color:var(--accent-ink)}
.ms .ms-line{margin:20px 0;align-items:flex-end;font-size:14px}
.ms .ms-line>span{align-self:center}
.ms .ms-switch{gap:0}
.ms-switch button{font-weight:600;border:1px solid var(--line);padding:7px 19px;min-height:42px}
.ms-switch button:first-child{border-radius:8px 0 0 8px}
.ms-switch button:last-child{border-radius:0 8px 8px 0}
.ms-switch button[aria-pressed=true]{background:var(--vp-c-brand-1);color:var(--vp-button-brand-text);border-color:var(--vp-c-brand-1)}
.ms :is(.ms-line,.ms-refs p,section){scroll-margin-top:150px}
.ms .ms-grid{display:grid;grid-template-columns:1fr 1.13fr;gap:30px 5%;margin:22px 0}
.ms .ms-grid>section{min-width:0}
.ms .ms-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 18px}
.ms label.ms-wide{margin-bottom:14px}
.ms :is(input,select){min-width:0;max-width:100%;width:100%;font-size:15px}
.ms .ms-line input{width:230px}
.ms .ms-line label{max-width:100%}
.ms h2{font-size:21px;margin-bottom:12px}
.ms .ms-stats{font-size:15px;margin-bottom:10px}
.ms .ms-eq,.ms .ms-result{padding:16px 20px;display:grid;gap:5px;background:var(--wash);border-left:3px solid var(--accent-ink);font-size:14px}
.ms .ms-eq b{font-size:19px}
.ms .ms-result{margin-top:20px}
.ms .ms-result strong{font-size:30px;line-height:1.4;color:var(--accent-ink)}
.ms .ms-result small{font-size:18px}
.ms .ms-warn{margin:10px 0;font-weight:550;font-size:14px;color:var(--accent-ink)}
.ms details,.ms .ms-data,.ms .ms-refs{border-top:1px solid var(--line);margin-top:25px;padding-top:20px}
.ms details summary{cursor:pointer;font-weight:600;color:var(--accent-ink)}
.ms details p,.ms .ms-refs p{font-size:14px;margin-top:9px}
.ms .ms-refs a{color:var(--vp-c-text-2);text-decoration:underline}
.ms .scrolltable{margin-top:16px}
.ms table{width:100%;border-collapse:collapse;font-size:14px}
.ms :is(th,td){text-align:right;padding:8px 11px;white-space:nowrap;border-bottom:1px solid var(--line)}
.ms :is(th,td):first-child,.ms-data :is(th,td):last-child{text-align:left}
.ms th{background:var(--vp-c-bg-alt)}
.ms td.chosen{background:var(--wash);font-weight:650}
.ms .ms-data table td:has(button){min-width:120px;white-space:nowrap}
@media(max-width:840px){.ms .ms-grid{grid-template-columns:minmax(0,1fr)}}
@media(max-width:560px){.ms .ms-tabs{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ms-tabs button{font-size:14px;height:100%}.ms .ms-fields{gap:11px}.ms :is(input,select){padding:0 6px;font-size:14px}.ms .ms-line{gap:10px 15px}}
.ms .ms-source{max-width:100%;width:min(400px,100%)}
.ms .ms-source select{max-width:100%;text-overflow:ellipsis}
.ms label.toggle{display:flex;align-items:center;gap:8px;flex-direction:row}
.ms label.toggle input{width:17px;height:17px;accent-color:var(--vp-c-brand-1)}
.ms .ms-data .scrolltable{max-height:510px;overflow:auto}
.ms .ms-data th{position:sticky;top:0;z-index:2}
.ms .ms-data td:first-child{position:sticky;left:0;background:var(--vp-c-bg);z-index:1}
</style>
