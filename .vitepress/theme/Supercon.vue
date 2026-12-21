<script setup>
import {computed,ref,shallowRef,watch} from 'vue'
import {aggregate,ranking,exportCsv,databases,sourceNames,systems} from './supercon.mjs'
import TcPlot from './TcPlot.vue'
const {data}=defineProps({data:Object})
const tab=ref('all'),metric=ref(0),direction=ref('abs'),family=ref(''),query=ref(''),page=ref(0)
const active=ref(null),values=shallowRef(null),failure=ref(false),reload=ref(0)
const term=ref(''),rowPage=ref(0),chosen=ref(null)
const fmt=n=>n.toLocaleString('ja-JP')
const coef=n=>n==null?'—':n.toFixed(4)
const label=computed(()=>metric.value?'Spearman ρ':'Pearson r')
const material=ref('')
const allRows=computed(()=>aggregate(data.groups,tab.value))
const counts=computed(()=>{
 const count={}
 for(const r of allRows.value){const id=data.systems[r.id];count[id]=(count[id]||0)+1}
 return count
})
const rows=computed(()=>material.value?allRows.value.filter(r=>data.systems[r.id]===material.value):allRows.value)
const nameOf=r=>systems[data.systems[r.id]][0]
const groupName=computed(()=>systems[material.value]?.[0]||'全材料系')
watch(tab,()=>{if(!counts.value[material.value])material.value=''})
watch(material,()=>{rowPage.value=0;chosen.value=null;term.value='';page.value=0})

const total=computed(()=>rows.value.reduce((n,r)=>n+r.raw.length,0))
const multi=computed(()=>rows.value.filter(r=>r.min!==r.max).length)
const ranked=computed(()=>ranking(data,tab.value,metric.value,direction.value,material.value))
const filtered=computed(()=>ranked.value.filter(f=>(!family.value||family.value===f.family)
 &&(f.name+' '+f.family).toLowerCase().includes(query.value.toLowerCase().trim())))
const top=computed(()=>filtered.value.slice(page.value*10,page.value*10+10))
function compareRadii(){
 family.value='';query.value=''
 const rank=ranked.value.findIndex(f=>f.name==='MagpieData range CovalentRadius')
 if(rank>=0){page.value=Math.floor(rank/10);active.value=ranked.value[rank].i}
}
const selected=computed(()=>filtered.value.find(f=>f.i===active.value)||top.value[0])
watch([tab,metric,direction,family,query],()=>{page.value=0;active.value=null},{flush:'sync'})
watch(page,()=>active.value=null,{flush:'sync'})
watch(tab,()=>term.value='')
watch(term,()=>rowPage.value=0)
const memo=new Map()
watch([()=>selected.value?.i,reload],async ([col],_,cleanup)=>{
 values.value=null;failure.value=false
 if(col==null)return
 const block=Math.floor(col/data.width)
 const ctrl=new AbortController()
 cleanup(()=>ctrl.abort())
 try{
  if(!memo.has(block)){
   const response=await fetch('/data/supercon-f'+block+'.json',{signal:ctrl.signal})
   if(!response.ok)throw Error('data')
   const result=await response.json()
   if(ctrl.signal.aborted)return
   if(memo.size>=4)memo.delete(memo.keys().next().value)
   memo.set(block,result)
  }
  const v=memo.get(block)[col%data.width]
  if(v.length!==data.groups.length)throw Error('size')
  values.value=v
 }catch{if(!ctrl.signal.aborted)failure.value=true}
},{immediate:true})
const points=computed(()=>values.value?rows.value.filter(r=>Number.isFinite(values.value[r.id])).map(r=>({id:r.id,x:values.value[r.id],tc:r.tc,system:data.systems[r.id]})).sort((a,b)=>counts.value[b.system]-counts.value[a.system]):[])
const searched=computed(()=>{
 const t=term.value.trim().toLowerCase()
 const matches=rows.value.filter(r=>!t||r.raw.some(v=>v[1].toLowerCase().includes(t)))
 // A longer formula may share the query prefix but have a different Tc.
 const exact=new Set(t?matches.filter(r=>r.raw.some(v=>v[1].toLowerCase()===t)):[])
 return matches.sort((a,b)=>Number(exact.has(b))-Number(exact.has(a))||b.tc-a.tc)
})
const table=computed(()=>searched.value.slice(rowPage.value*10,rowPage.value*10+10))
const focus=computed(()=>rows.value.find(r=>r.id===chosen.value)||(!term.value.trim()&&searched.value.find(r=>r.formula==='YBa2Cu3O7'))||searched.value[0])
watch([tab,term,rowPage],()=>{chosen.value=null})
watch(tab,()=>rowPage.value=0)
const outputName=computed(()=>'supercon-'+tab.value+'-'+(material.value||'all-systems'))
function exportRanking(){
 exportCsv(outputName.value+'-correlations',[['system','rank','family','feature','Pearson_r','Spearman_rho','N'],...filtered.value.map(f=>[groupName.value,f.rank,f.family,f.name,f.r,f.rho,f.n])])
}
function exportRows(){
 exportCsv(outputName.value+'-Tc',[['system','formula','Tc_median_K','Tc_min_K','Tc_max_K','sources','records',selected.value.name],
 ...searched.value.map(r=>[nameOf(r),r.formula,r.tc,r.min,r.max,r.sources,r.raw.length,values.value[r.id]])])
}
const types={corroborated:'論文報告と一致・測定の対応は未確認',experiment:'実験・原論文確認済み',compiled:'資料収録値・原論文未確認',extracted:'自動抽出・未確認',theory:'理論予測',rejected:'誤対応',pending:'照合待ち'}
const pressures={ambient:'常圧',applied:'加圧',unknown:'圧力不明'}
const reviews=new Map(data.reviews.map(v=>[v.source+':'+v.id,v]))
const high=data.history.filter(x=>x[2]>=200)
const en=typeof location!=='undefined'&&location.pathname.startsWith('/en/')
const highStatus=Object.fromEntries(['pending','rejected','theory'].map(kind=>[kind,high.filter(r=>r[6]===kind).length]))
const nimsHigh=high.filter(r=>r[0]==='nims').length
const missingPressure=high.filter(r=>!r[3]).length
function exportHistory(){
 exportCsv('supercon-review',[['source','formula','original_Tc_K','original_pressure','row_or_id','source_DOI','status','pressure_class','accepted_Tc_K','evidence','review_date'],
  ...data.history.map(r=>[...r,reviews.get(r[0]+':'+r[4])?.date])])
}
function exportSource(){
 exportCsv(outputName.value+'-records',[['system','representative_formula','source','formula','Tc_K','pressure','row_or_id','DOI','status','pressure_class','original_Tc_K','verified_experiment','review_date','extraction','evidence'],
 ...searched.value.flatMap(r=>r.raw.map(v=>{
  const review=reviews.get(v[0]+':'+v[4])
  return [nameOf(r),r.formula,...v,review?.before??v[2],v[6]==='experiment',review?.date,v[0]==='nims'?'automatic':'compiled',review?.evidence]
 }))])
}
</script>
<template>
 <section class="tc">
  <nav class="tabs" aria-label="データの切り替え">
   <button v-for="(name,key) in databases" :key="key" :aria-pressed="tab===key" @click="tab=key">{{name}}</button>
  </nav>
  <div class="systems" role="group" aria-label="材料系で絞り込む">
   <button :aria-pressed="!material" @click="material=''">全材料系 <span>{{fmt(allRows.length)}}</span></button>
   <button v-for="([name,light,dark],key) in systems" :key="key" :disabled="!counts[key]" :aria-pressed="material===key"
    @click="material=material===key?'':key">
    <span class="dot" :style="{'--light':light,'--dark':dark}"/>{{name}} <span>{{fmt(counts[key]||0)}}</span>
   </button>
  </div>
  <small>凡例を選ぶと散布図・相関順位・一覧・CSVが切り替わります。分類は<a href="#systems">組成に基づく推定</a>です。</small>
  <p class="summary" aria-live="polite"><strong>{{groupName}}　{{fmt(rows.length)}} 組成</strong>　記録 {{fmt(total)}} 件（転移温度が複数ある組成 {{fmt(multi)}} 件）</p>
  <p v-if="tab==='all'">UCI・Lee の収録値に、原論文で確認した実験値を加えた集計です。同じ原子比では重複する温度を一度だけ数え、中央値を示します。圧力や結晶構造が異なる記録を含みます。<a href="#references">出典 [1–3]</a></p>
  <p v-else-if="tab==='verified'">原論文で組成と転移温度を照合した実験値です。少数の組成から得た相関は一般化できません。</p>
  <p v-else-if="tab==='paired'">UCI と Lee の収録値を統合しています。両方に収録された値が独立の測定に由来するとは限りません。</p>
  <p v-else-if="tab==='uci'">元素ごとの組成量と転移温度を使用。圧力の記録はありません。<a href="#ref-uci">[1]</a></p>
  <p v-else-if="tab==='lee'">SuperCon の整理版で、常圧・加圧の区分を含みます。収録値は整数 K です。<a href="#ref-lee">[2]</a></p>
  <p v-else-if="tab==='nims'" class="warning">SuperCon2 の未確認の自動抽出値を含む探索用の集計です。超伝導以外の転移や理論値が混在する可能性があります。<a href="#ref-nims">[3]</a></p>
  <p v-else>標準集計のうち常圧の記録だけを使用します。圧力が不明の記録は含みません。</p>
  <details class="review-log">
   <summary>転移温度の訂正・保留と機械学習の採用基準</summary>
   <template v-if="en">
    <p>The source datasets contain {{high.length}} records at or above 200 K. Of these, {{nimsHigh}} come from NIMS and {{missingPressure}} lack pressure information. We excluded {{highStatus.rejected}} misidentified records and {{highStatus.theory}} theoretical predictions. Another {{highStatus.pending}} records await verification and are excluded from the analysis. A high temperature alone does not imply an error.</p>
    <p>On 21 December 2026, we corrected the transition temperature of YBa₂Cu₂.₇Co₀.₃O₇ from 300 K to 33 K based on the <a href="https://doi.org/10.1063/1.1850383">original paper</a>.</p>
    <p>The 250 K value for LaH₁₀ in Lee’s compilation agrees with <a href="https://doi.org/10.1038/s41586-019-1201-8">measurements at about 170 GPa</a>. We cannot identify the exact measurement, so we exclude this record from the verified training set.</p>
    <p>For <a href="https://doi.org/10.1103/PhysRevB.94.184506">BaPt₂As₂</a>, we retained 3.8 K under pressure and excluded 300 K. The reported 280 K for <a href="https://arxiv.org/abs/1507.08525">H₃S₀.₉₂₅P₀.₀₇₅</a> is a theoretical prediction.</p>
   </template>
   <template v-else>
   <p>原資料の200 K以上の記録は {{high.length}} 件です。うち NIMS 由来は {{nimsHigh}} 件、圧力欄が空欄の記録は {{missingPressure}} 件です。誤対応 {{highStatus.rejected}} 件、理論予測 {{highStatus.theory}} 件、確認保留 {{highStatus.pending}} 件を集計から除外しました。高温であることだけでは誤りと判断できません。</p>
   <p>2026-12-21　YBa₂Cu₂.₇Co₀.₃O₇ の転移温度を 300 K から 33 K に訂正しました。<a href="https://doi.org/10.1063/1.1850383">原論文</a></p>
   <p>Lee の LaH₁₀（250 K、加圧）は<a href="https://doi.org/10.1038/s41586-019-1201-8">約170 GPaでの実験報告</a>と一致します。個別の測定との対応が不明のため、原論文確認済みの学習用データには含めていません。</p>
   <p>BaPt₂As₂ は加圧下の 3.8 K を採用し、300 K は除外しました。リンを添加した硫化水素の 280 K は理論予測です。<a href="https://doi.org/10.1103/PhysRevB.94.184506">BaPt₂As₂</a> · <a href="https://arxiv.org/abs/1507.08525">H₃S₀.₉₂₅P₀.₀₇₅</a></p>
   </template>
   <button class="link" @click="exportHistory">訂正・保留・確認の記録をCSVで保存</button>
   <p v-if="en">Machine learning uses verified experiments by default. For exploratory regression, you can select <a href="/en/ml?data=superconMatched">compositions for which UCI and Lee agree</a>. We have not checked each of these records against the original paper.</p>
   <p v-else>機械学習の初期設定は原論文確認済みの実験値のみです。回帰の検討には、<a href="/ml?data=superconMatched">UCI・Lee の一致データ</a>も選べます。こちらは原論文との照合を済ませたデータではありません。</p>
  </details>
  <div class="filters">
   <label>相関係数<select v-model="metric"><option :value="0">Pearson r（線形）</option><option :value="1">Spearman ρ（順位）</option></select></label>
   <label>並び順<select v-model="direction"><option value="abs">絶対値の大きい順</option><option value="positive">正の相関から</option><option value="negative">負の相関から</option></select></label>
   <label>特徴量の種類<select v-model="family"><option value="">すべて</option><option v-for="g in new Set(data.families)" :key="g">{{g}}</option></select></label>
   <label>特徴量を検索<input v-model="query" type="search" placeholder="例　Electronegativity"></label>
  </div>
  <div class="charts">
   <section>
    <h2>転移温度との相関</h2>
    <small>{{filtered.length}} / {{ranked.length}} 特徴量　選択範囲の順位 · {{label}}</small>
    <p v-if="!filtered.length">該当する特徴量がありません。検索条件を変更してください。</p>
    <button v-for="f in top" :key="f.i" class="rank" :aria-pressed="selected?.i===f.i" @click="active=f.i">
     <small>{{f.rank}}</small><span>{{f.family==='ElementFraction'?'原子分率　':''}}{{f.name}}
      <span class="rail"><i :class="{negative:f.v<0}" :style="{width:Math.abs(f.v||0)*50+'%',left:50+Math.min(0,f.v||0)*50+'%'}"/></span>
     </span><b>{{coef(f.v)}}</b>
    </button>
    <nav v-if="filtered.length" class="pages" aria-label="相関順位のページ">
     <button :disabled="!page" @click="page--">前へ</button>{{page+1}} / {{Math.ceil(filtered.length/10)}}<button :disabled="(page+1)*10>=filtered.length" @click="page++">次へ</button>
    </nav>
    <button class="link" :disabled="!filtered.length" @click="exportRanking">相関係数をCSVで保存 ↓</button>
   </section>
   <section v-if="selected" class="chart">
    <small>{{groupName}}　／　{{selected.family}}　有効 {{fmt(selected.n)}} 組成</small>
    <h2>{{selected.family==='ElementFraction'?'原子分率　':''}}{{selected.name}}</h2>
    <p class="coeff">Pearson r　<b>{{coef(selected.r)}}</b>　 Spearman ρ　<b>{{coef(selected.rho)}}</b></p>
    <p v-if="failure">特徴量を取得できませんでした。<button class="link" @click="reload++">再試行</button></p>
    <p v-else-if="!values" role="status">散布図を読み込んでいます…</p>
    <template v-else>
     <TcPlot :points="points" :feature="selected.name" :selected="focus?.id" @select="chosen=$event"/>
     <p class="axis">{{selected.name}}</p>
     <div v-if="!material" class="plot-legend">
      <template v-for="([name,light,dark],key) in systems" :key="key">
       <span v-if="counts[key]"><span class="dot" :style="{'--light':light,'--dark':dark}"/>{{name}}</span>
      </template>
     </div>
     <p v-if="!material && selected.family==='ElementFraction'" class="tip">
      {{selected.name}} を含まない組成は横軸の 0 に重なります。
      <button class="link" @click="compareRadii">共有結合半径の差で比較</button>
     </p>
     <p v-if="selected.v==null">値が一定、または有効な組成が3件未満のため、相関係数を定義できません。</p>
     <small>点を選ぶと組成と出典を確認できます。重なった点は組成一覧から選択できます。</small>
     <div v-if="focus" class="readout">
      <p><span class="dot" :style="{'--light':systems[data.systems[focus.id]][1],'--dark':systems[data.systems[focus.id]][2]}"/>{{nameOf(focus)}}</p>
      <strong>{{focus.formula}}　{{+focus.tc.toPrecision(8)}} K</strong>
      <p>特徴量 {{values[focus.id]??'欠測'}}　／　転移温度 {{focus.min}}–{{focus.max}} K</p>
      <details :key="focus.id"><summary>記録と出典（{{focus.raw.length}} 件）</summary>
       <div class="records"><p v-for="([s,f,t,pressure,id,doi,kind,press],k) in focus.raw" :key="k">
        {{f}}　{{t}} K　{{types[kind]}}　{{pressures[press]}} <span v-if="pressure&&!['ambient pressure','applied pressure'].includes(pressure)">（{{pressure}}）</span>
        <a :href="'#ref-'+s">{{sourceNames[s]}} #{{id}}</a> <a v-if="doi" :href="'https://doi.org/'+doi">原論文 ↗</a>
       </p></div>
      </details>
     </div>
    </template>
   </section>
  </div>
  <section v-if="selected&&values">
   <h2>組成ごとの転移温度</h2>
   <p>下の検索は一覧とCSVのみに適用されます。相関と散布図は選択したデータ全体が対象です。</p>
   <div class="filters">
    <label>組成式で検索（{{fmt(searched.length)}} 組成）<input v-model="term" type="search" placeholder="例　MgB2、FeSe"></label>
    <button class="export" :disabled="!searched.length" @click="exportRows">組成別のCSV</button>
    <button class="secondary" :disabled="!searched.length" @click="exportSource">個別の記録・確認状況・出典のCSV</button>
   </div>
   <div class="scroll">
    <table><thead><tr><th>組成式</th><th>材料系</th><th>Tc 中央値 (K)</th><th>最小–最大 (K)</th><th>{{selected.name}}</th><th>収録元</th></tr></thead>
     <tbody><tr v-for="row in table" :key="row.id" :class="{marked:row.id===focus?.id}">
      <td><button class="link" @click="chosen=row.id">{{row.formula}}</button></td><td><span class="dot" :style="{'--light':systems[data.systems[row.id]][1],'--dark':systems[data.systems[row.id]][2]}"/>{{nameOf(row)}}</td><td>{{+row.tc.toPrecision(8)}}</td><td>{{row.min}}–{{row.max}}</td><td>{{values[row.id]??'—'}}</td><td>{{row.sources}}</td>
     </tr></tbody>
    </table>
   </div>
   <nav v-if="searched.length" class="pages" aria-label="組成一覧のページ"><button :disabled="!rowPage" @click="rowPage--">前へ</button>{{rowPage+1}} / {{Math.ceil(searched.length/10)}}<button :disabled="(rowPage+1)*10>=searched.length" @click="rowPage++">次へ</button></nav>
  </section>
  <section class="method">
   <h2 id="systems">材料系の分け方</h2>
   <p>組成式に含まれる元素で分類しています。単体を分けた後、次の順で最初に当てはまる系にだけ数えます。同じ組成には全資料で共通のラベルを付けます。</p>
   <ol>
    <li>Cu と O を含む組成は Cu 系。Fe と、P・As・Sb・Bi・S・Se・Te のいずれかを含む組成は Fe 系です。水素を添加した鉄ヒ素系も Fe 系に含みます。</li>
    <li>水素系は H の原子分率が 1/3 以上で、C・N・O を含まない組成です。水和物や有機物との混同を減らすための便宜的な基準です。水素量の少ない水素化物は対象外です。</li>
    <li>残りは Ni と O、O、Mg と B、B、C、S・Se・Te のいずれか、その他の順に分類します。</li>
   </ol>
   <p>例えば YBa₂Cu₃O₇ は Cu 系、FeSe は Fe 系、LaH₁₀ は水素系です。結晶相や超伝導機構の同定には構造情報と原論文が必要です。分類閾値は本サイト独自のものです。<a href="https://github.com/rd070672/ai.bussei/blob/main/scripts/supercon_stats.py">分類と集計のコード</a></p>
   <h2>相関の読み方</h2>
   <p>目的変数は超伝導転移温度 Tc（K）です。Pearson の r は直線的な関係、Spearman の ρ は順位の対応を表します。どちらも −1 から 1 の範囲で、正なら特徴量が大きいほど Tc が高く、負なら低くなる傾向を示します。棒の中央が 0 です。</p>
   <p>例えば、MagpieData mean Electronegativity は各元素の電気陰性度を原子分率で重み付けした平均です。range は最大値と最小値の差、avg_dev は平均からの絶対偏差の加重平均です。ElementFraction は選んだ元素の原子分率です。</p>
   <p>組成だけでは結晶構造や圧力、試料の作製条件を区別できません。銅酸化物など特定の材料群が多いことや、特徴量同士の類似性も順位に影響します。相関は因果関係や未知試料の予測精度を示しません。</p>
   <details>
    <summary>収録条件と計算方法</summary>
    <p>元素記号と正の係数からなる組成式、0 K より高く 300 K 以下の転移温度に限定しました。分数で表した原子比を比較し、元素の記載順や式全体の倍率だけが違う場合は同じ組成としました。表示には採用した最初の組成式を使います。</p>
    <p>同じ組成・同じ温度の報告は一度だけ数え、温度が複数あれば異なる値の中央値を採用します。元の記録は圧力と出典を含めて別に保持しています。UCI と Lee らのデータは収録範囲が重なるため、独立した再現実験とはみなせません。</p>
    <p v-for="(c,key) in data.counts" :key="key"><b>{{databases[key]}}</b>　{{fmt(Object.values(c).reduce((a,b)=>a+b,0))}} 件中 {{fmt(c.used)}} 件が一次抽出の対象です。除外は論文条件 {{fmt(c.paper||0)}} 件、変数・ドープ表記 {{fmt(c.variable||0)}} 件、温度条件 {{fmt(c.temperature||0)}} 件、組成条件 {{fmt(c.formula||0)}} 件です。</p>
    <p>SuperCon2 では DOI があり、表題に superconduct、cuprate、pnictide、meissner のいずれかを含む論文から、変数・ドープ欄が空で、転移温度が単一の数値と K で記された記録を採用しました。組成式に括弧や不定比の記号、同じ元素の重複がある記録は除外しています。一次抽出後に原論文の照合結果と保留条件を適用します。</p>
    <p>matminer {{data.versions.matminer}} の組成特徴量を使用しました。元素物性表の欠測には各プリセットの補完処理を適用し、残る非有限値は列ごとに除外しています。特徴量は有効数字10桁で保存し、同順位は平均順位で扱います。一定値などで計算できない項目は末尾に「—」で残しています。</p>
    <a href="https://github.com/rd070672/ai.bussei/blob/main/scripts/supercon.py">抽出と相関計算のコード ↗</a>
   </details>
  </section>
  <section id="references" class="method">
   <h2>出典・参考文献</h2>
   <p id="ref-uci">[1] K. Hamidieh, <a href="https://doi.org/10.24432/C53P47">Superconductivty Data</a>, UCI Machine Learning Repository (2018). unique_m.csv の元素量と転移温度を使用。</p>
   <p id="ref-lee">[2] S. Lee and O. A. von Lilienfeld, <a href="https://doi.org/10.5281/zenodo.14052692">High-Tc superconductor candidates proposed by machine learning</a>, Zenodo (2024). 整理済みの SuperCon の組成・温度・圧力区分を使用。予測値は含みません。</p>
   <p id="ref-nims">[3] L. Foppiano, <a href="https://doi.org/10.48505/nims.3735">Supercon 2 Dataset</a>, NIMS Materials Data Repository (2022), v22.12.03. <a href="https://doi.org/10.1080/27660400.2022.2153633">文献からの抽出方法</a>。</p>
   <p>資料 [1–3] は <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>。Bussei Data & AI で抽出、表記の統一、重複整理、特徴量と相関の計算を行いました。</p>
   <p>[4] L. Ward et al., <a href="https://doi.org/10.1016/j.commatsci.2018.05.018">Matminer: An open source toolkit for materials data mining</a>, Comput. Mater. Sci. 152, 60–69 (2018). <a href="https://hackingmaterials.lbl.gov/matminer/matminer.featurizers.composition.html">組成特徴量の定義</a>。</p>
   <p>[5] L. Ward et al., <a href="https://doi.org/10.1038/npjcompumats.2016.28">A general-purpose machine learning framework for predicting properties of inorganic materials</a>, npj Comput. Mater. 2, 16028 (2016).</p>
  </section>
 </section>
</template>
<style scoped>
.review-log{border-block:1px solid var(--vp-c-divider);padding:12px 0;margin-block:14px;overflow-wrap:anywhere}.review-log summary{cursor:pointer;font-weight:600}.review-log a{text-decoration:underline}
.tc{--edge:var(--vp-c-divider);--ink:var(--vp-c-brand-1);line-height:1.75;margin-top:25px;font-size:15px}
.tc h2{font-size:21px;line-height:1.45;margin:8px 0;overflow-wrap:anywhere}
.tc a,.tc .link{color:var(--ink);text-decoration:underline;text-underline-offset:3px}
.tc button:disabled{opacity:.45;cursor:default}
.tc small{font-size:13px;color:var(--vp-c-text-2)}
.tabs,.filters,.pages{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.tabs{border-bottom:1px solid var(--edge);gap:8px 20px}
.tabs button{padding:9px 0 7px;color:var(--vp-c-text-2);border-bottom:3px solid transparent;font-weight:650}
.tabs button[aria-pressed=true]{border-color:currentColor;color:var(--ink)}
.systems{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(222px,100%),1fr));gap:6px 10px;margin:16px 0 6px}
.systems button{display:flex;align-items:center;gap:6px;border:1px solid var(--edge);border-radius:7px;padding:7px 10px;font-size:13px;text-align:left;min-height:39px}
.plot-legend{display:flex;flex-wrap:wrap;gap:3px 12px;margin:10px 0;font-size:12px}
.plot-legend>span{white-space:nowrap}
.tip{font-size:13px;padding-bottom:6px}
.systems button span:last-child{margin-left:auto;flex:none;white-space:nowrap;font-variant-numeric:tabular-nums}
.systems button:is([aria-pressed=true],:hover){border-color:var(--ink);background:var(--vp-c-brand-soft)}
.systems button[aria-pressed=true]{font-weight:bold}
.dot{display:inline-block;width:11px;height:11px;border-radius:50%;background:var(--light);flex-shrink:0;margin-right:4px}
.dark .dot{background:var(--dark)}
@media(max-width:480px){.tc .systems button{display:grid;grid-template-columns:auto 1fr;gap:1px 4px;align-content:center}.tc .systems button span:last-child{grid-column:2;font-size:12px;margin-left:0}.tc .systems button:first-child{display:flex;flex-direction:column;align-items:start;justify-content:center;padding-left:13px}}
.method ol{list-style:decimal;padding-left:1.4em}
@media(max-width:540px){.systems{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.systems button{padding:5px;gap:3px;font-size:12px;line-height:1.4;flex-wrap:wrap}.dot{margin-right:1px;width:9px;height:9px}}
.summary{margin:18px 0 4px}
.summary strong{font-size:22px}
.warning{background:var(--vp-c-brand-soft);padding:10px 14px;margin:12px 0;border-radius:6px;font-size:14px}
.filters{margin:22px 0;gap:12px;align-items:end}
.filters label{flex:1 1 175px;min-width:0}
.filters :is(select,input),.pages button,.secondary{border:1px solid var(--edge);background:var(--vp-c-bg-soft);border-radius:7px;color:var(--vp-c-text-1);padding:8px 12px;min-height:42px}
.filters :is(select,input){width:100%;font-size:16px;appearance:auto}
.charts{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,6fr);gap:4%;align-items:start;margin:24px 0 42px;border-block:1px solid var(--edge);padding:22px 0}
.rank{width:100%;display:grid;grid-template-columns:30px 1fr 61px;text-align:left;gap:6px;align-items:center;padding:8px 6px;border-bottom:1px solid var(--edge);font-size:13px;line-height:1.4}
.rank span{min-width:0;overflow-wrap:anywhere}
.rank b{text-align:right;font-variant-numeric:tabular-nums}
.rank:hover,.rank[aria-pressed=true],.marked{background:var(--vp-c-brand-soft)}
.rank[aria-pressed=true]{box-shadow:inset 3px 0 var(--ink)}
.rail{display:block;height:6px;margin-top:5px;background:var(--vp-c-default-soft);position:relative}
.rail:after{position:absolute;left:50%;top:-2px;height:10px;width:1px;content:'';background:var(--vp-c-text-2)}
.rail i{background:#d26918;position:absolute;height:100%;border-radius:1px;margin:0}.rail i.negative{background:#478bcb}
.pages{margin:15px 0;justify-content:center;font-size:14px;gap:18px}
.chart{padding-top:6px}.axis{text-align:center;overflow-wrap:anywhere;font-weight:600}
.readout{padding:14px 18px;border-left:3px solid var(--ink);background:var(--vp-c-bg-soft);margin-top:14px}
.records{max-height:220px;overflow:auto;font-size:13px}
.records p{padding:8px 0;border-top:1px solid var(--edge)}
.scroll{overflow:auto}.scroll table{width:100%;font-size:14px;text-align:left;border-collapse:collapse}
.scroll td,.scroll th{padding:7px 10px;white-space:nowrap;border-bottom:1px solid var(--edge)}
.tc summary{cursor:pointer;color:var(--ink);font-weight:600}
.method{margin:34px 0;max-width:86ch}
.method p,details{margin:10px 0}
@media(max-width:820px){.charts{grid-template-columns:100%;gap:22px}.tabs{gap:4px 12px;font-size:14px}.tc{font-size:14px}.filters label{flex-basis:140px}.readout{padding:12px}.rank{min-height:44px}}
</style>
