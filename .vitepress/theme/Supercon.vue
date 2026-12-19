<script setup>
import {computed,ref,shallowRef,watch} from 'vue'
import {aggregate,ranking,exportCsv,databases,sourceNames} from './supercon.mjs'
import TcPlot from './TcPlot.vue'
const {data}=defineProps({data:Object})
const tab=ref('all'),metric=ref(0),direction=ref('abs'),family=ref(''),query=ref(''),page=ref(0)
const active=ref(null),values=shallowRef(null),failure=ref(false),reload=ref(0)
const term=ref(''),rowPage=ref(0),chosen=ref(null)
const fmt=n=>n.toLocaleString('ja-JP')
const coef=n=>n==null?'—':n.toFixed(4)
const label=computed(()=>metric.value?'Spearman ρ':'Pearson r')
const rows=computed(()=>aggregate(data.groups,tab.value))
const total=computed(()=>rows.value.reduce((n,r)=>n+r.raw.length,0))
const multi=computed(()=>rows.value.filter(r=>r.min!==r.max).length)
const ranked=computed(()=>ranking(data,tab.value,metric.value,direction.value))
const filtered=computed(()=>ranked.value.filter(f=>(!family.value||family.value===f.family)
 &&(f.name+' '+f.family).toLowerCase().includes(query.value.toLowerCase().trim())))
const top=computed(()=>filtered.value.slice(page.value*10,page.value*10+10))
const selected=computed(()=>filtered.value.find(f=>f.i===active.value)||top.value[0])
watch([tab,metric,direction,family,query],()=>{page.value=0;active.value=null},{flush:'sync'})
watch(page,()=>active.value=null)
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
const points=computed(()=>values.value?rows.value.filter(r=>Number.isFinite(values.value[r.id])).map(r=>({id:r.id,x:values.value[r.id],tc:r.tc})):[])
const searched=computed(()=>{
 const t=term.value.trim().toLowerCase()
 return rows.value.filter(r=>!t||r.raw.some(v=>v[1].toLowerCase().includes(t))).sort((a,b)=>b.tc-a.tc)
})
const table=computed(()=>searched.value.slice(rowPage.value*10,rowPage.value*10+10))
const focus=computed(()=>rows.value.find(r=>r.id===chosen.value)||searched.value.find(r=>r.formula==='YBa2Cu3O7')||searched.value[0])
watch([tab,term,rowPage],()=>{chosen.value=null})
watch(tab,()=>rowPage.value=0)
const outputName=computed(()=>'supercon-'+tab.value)
function exportRanking(){
 exportCsv(outputName.value+'-correlations',[['rank','family','feature','Pearson_r','Spearman_rho','N'],...filtered.value.map(f=>[f.rank,f.family,f.name,f.r,f.rho,f.n])])
}
function exportRows(){
 exportCsv(outputName.value+'-Tc',[['formula','Tc_median_K','Tc_min_K','Tc_max_K','sources','records',selected.value.name],
 ...searched.value.map(r=>[r.formula,r.tc,r.min,r.max,r.sources,r.raw.length,values.value[r.id]])])
}
function exportSource(){
 exportCsv(outputName.value+'-records',[['representative_formula','source','formula','Tc_K','pressure','row_or_id','DOI'],
 ...searched.value.flatMap(r=>r.raw.map(([s,...v])=>[r.formula,s,...v]))])
}
</script>
<template>
 <section class="tc">
  <nav class="tabs" aria-label="データの切り替え">
   <button v-for="(name,key) in databases" :key="key" :aria-pressed="tab===key" @click="tab=key">{{name}}</button>
  </nav>
  <p class="summary" aria-live="polite"><strong>{{fmt(rows.length)}} 組成</strong>　{{fmt(total)}} 件の記録のうち、{{fmt(multi)}} 組成に複数の転移温度があります。</p>
  <p v-if="tab==='all'">同じ原子比の組成を1点にまとめ、重複を除いた転移温度の中央値を使います。測定圧力や結晶構造が異なる場合も含みます。<a href="#references">出典 [1–3]</a></p>
  <p v-else-if="tab==='paired'">文献からの自動抽出値を除いた統合版です。機械学習の標準データにもこの集計を使います。<a href="#ref-uci">[1, 2]</a></p>
  <p v-else-if="tab==='uci'">元素ごとの組成量と転移温度を使用。圧力の記録はありません。<a href="#ref-uci">[1]</a></p>
  <p v-else-if="tab==='lee'">SuperCon の整理版で、常圧・加圧の区分を含みます。収録値は整数 K です。<a href="#ref-lee">[2]</a></p>
  <p v-else-if="tab==='nims'">論文からの自動抽出値です。超伝導以外の転移や試料の誤対応が残る可能性があるため、原論文もご確認ください。<a href="#ref-nims">[3]</a></p>
  <p v-else>常圧と明記された Lee らの記録と SuperCon2 の記録だけを集計します。圧力不明の UCI は含みません。<a href="#ref-lee">[2, 3]</a></p>
  <p v-if="['all','nims','ambient'].includes(tab)" class="warning">SuperCon2 は文献からの自動抽出で、誤抽出や理論値が混在します。高温の点だけで超伝導の実証とは判断できません。<button class="link" @click="tab='paired'">自動抽出を除いて比較</button></p>
  <div class="filters">
   <label>相関係数<select v-model="metric"><option :value="0">Pearson r（線形）</option><option :value="1">Spearman ρ（順位）</option></select></label>
   <label>並び順<select v-model="direction"><option value="abs">絶対値の大きい順</option><option value="positive">正の相関から</option><option value="negative">負の相関から</option></select></label>
   <label>特徴量の種類<select v-model="family"><option value="">すべて</option><option v-for="g in new Set(data.families)" :key="g">{{g}}</option></select></label>
   <label>特徴量を検索<input v-model="query" type="search" placeholder="例　Electronegativity"></label>
  </div>
  <div class="charts">
   <section>
    <h2>転移温度との相関</h2>
    <small>{{filtered.length}} / {{ranked.length}} 特徴量　全体順位 · {{label}}</small>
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
    <small>{{selected.family}}　有効 {{fmt(selected.n)}} 組成</small>
    <h2>{{selected.family==='ElementFraction'?'原子分率　':''}}{{selected.name}}</h2>
    <p class="coeff">Pearson r　<b>{{coef(selected.r)}}</b>　 Spearman ρ　<b>{{coef(selected.rho)}}</b></p>
    <p v-if="failure">特徴量を取得できませんでした。<button class="link" @click="reload++">再試行</button></p>
    <p v-else-if="!values" role="status">散布図を読み込んでいます…</p>
    <template v-else>
     <TcPlot :points="points" :feature="selected.name" :selected="focus?.id" @select="chosen=$event"/>
     <p class="axis">{{selected.name}}</p>
     <p v-if="selected.v==null">値が一定、または有効な組成が3件未満のため、相関係数を定義できません。</p>
     <small>点を選ぶと組成と出典を確認できます。重なった点は組成一覧から選択できます。</small>
     <div v-if="focus" class="readout">
      <strong>{{focus.formula}}　{{+focus.tc.toPrecision(8)}} K</strong>
      <p>特徴量 {{values[focus.id]??'欠測'}}　／　転移温度 {{focus.min}}–{{focus.max}} K</p>
      <details :key="focus.id"><summary>測定値と出典（{{focus.raw.length}} 件）</summary>
       <div class="records"><p v-for="([s,f,t,pressure,id,doi],k) in focus.raw" :key="k">
        {{f}}　{{t}} K　{{pressure==='ambient pressure'?'常圧':pressure==='applied pressure'?'加圧':pressure||'圧力不明'}}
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
    <button class="secondary" :disabled="!searched.length" @click="exportSource">元の記録と出典のCSV</button>
   </div>
   <div class="scroll">
    <table><thead><tr><th>組成式</th><th>Tc 中央値 (K)</th><th>最小–最大 (K)</th><th>{{selected.name}}</th><th>収録元</th></tr></thead>
     <tbody><tr v-for="row in table" :key="row.id" :class="{marked:row.id===focus?.id}">
      <td><button class="link" @click="chosen=row.id">{{row.formula}}</button></td><td>{{+row.tc.toPrecision(8)}}</td><td>{{row.min}}–{{row.max}}</td><td>{{values[row.id]??'—'}}</td><td>{{row.sources}}</td>
     </tr></tbody>
    </table>
   </div>
   <nav v-if="searched.length" class="pages" aria-label="組成一覧のページ"><button :disabled="!rowPage" @click="rowPage--">前へ</button>{{rowPage+1}} / {{Math.ceil(searched.length/10)}}<button :disabled="(rowPage+1)*10>=searched.length" @click="rowPage++">次へ</button></nav>
  </section>
  <section class="method">
   <h2>相関の読み方</h2>
   <p>目的変数は超伝導転移温度 Tc（K）です。Pearson の r は直線的な関係、Spearman の ρ は順位の対応を表します。どちらも −1 から 1 の範囲で、正なら特徴量が大きいほど Tc が高く、負なら低くなる傾向を示します。棒の中央が 0 です。</p>
   <p>例えば、MagpieData mean Electronegativity は各元素の電気陰性度を原子分率で重み付けした平均です。range は最大値と最小値の差、avg_dev は平均からの絶対偏差の加重平均です。ElementFraction は選んだ元素の原子分率です。</p>
   <p>組成だけでは結晶構造や圧力、試料の作製条件を区別できません。銅酸化物など特定の材料群が多いことや、特徴量同士の類似性も順位に影響します。相関は因果関係や未知試料の予測精度を示しません。</p>
   <details>
    <summary>収録条件と計算方法</summary>
    <p>元素記号と正の係数からなる組成式、0 K より高く 300 K 以下の転移温度に限定しました。分数で表した原子比を比較し、元素の記載順や式全体の倍率だけが違う場合は同じ組成としました。表示には採用した最初の組成式を使います。</p>
    <p>同じ組成・同じ温度の報告は一度だけ数え、温度が複数あれば異なる値の中央値を採用します。元の記録は圧力と出典を含めて別に保持しています。UCI と Lee らのデータは収録範囲が重なるため、独立した再現実験とはみなせません。</p>
    <p v-for="(c,key) in data.counts" :key="key"><b>{{databases[key]}}</b>　{{fmt(Object.values(c).reduce((a,b)=>a+b,0))}} 件中 {{fmt(c.used)}} 件を採用。除外は論文条件 {{fmt(c.paper||0)}} 件、変数・ドープ表記 {{fmt(c.variable||0)}} 件、温度条件 {{fmt(c.temperature||0)}} 件、組成条件 {{fmt(c.formula||0)}} 件です。</p>
    <p>SuperCon2 では DOI があり、表題に superconduct、cuprate、pnictide、meissner のいずれかを含む論文から、変数・ドープ欄が空で、転移温度が単一の数値と K で記された記録を採用しました。組成式に括弧や不定比の記号、同じ元素の重複がある記録は除外しています。常圧のみの集計では圧力欄が「ambient pressure」の記録と Lee らの常圧記録を使います。</p>
    <p>matminer {{data.versions.matminer}} の組成特徴量を使用しました。元素物性表の欠測には各プリセットの補完処理を適用し、残る非有限値は列ごとに除外しています。特徴量は有効数字10桁で保存し、同順位は平均順位で扱います。一定値などで計算できない項目は末尾に「—」で残しています。</p>
    <a href="https://github.com/rd070672/ai.bussei/blob/main/scripts/supercon.py">抽出と相関計算のコード ↗</a>
   </details>
  </section>
  <section id="references" class="method">
   <h2>出典・参考文献</h2>
   <p id="ref-uci">[1] K. Hamidieh, <a href="https://doi.org/10.24432/C53P47">Superconductivty Data</a>, UCI Machine Learning Repository (2018). unique_m.csv の元素量と転移温度を使用。</p>
   <p id="ref-lee">[2] S. Lee and O. A. von Lilienfeld, <a href="https://doi.org/10.5281/zenodo.14052692">High-Tc superconductor candidates proposed by machine learning</a>, Zenodo (2024). 整理済みの SuperCon の組成・温度・圧力区分を使用。予測値は含みません。</p>
   <p id="ref-nims">[3] L. Foppiano, <a href="https://doi.org/10.48505/nims.3735">Supercon 2 Dataset</a>, NIMS Materials Data Repository (2022), v22.12.03. <a href="https://doi.org/10.1080/27660400.2022.2153633">文献からの抽出方法</a>。</p>
   <p>資料 [1–3] は <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>。Bussei AI で抽出、表記の統一、重複整理、特徴量と相関の計算を行いました。</p>
   <p>[4] L. Ward et al., <a href="https://doi.org/10.1016/j.commatsci.2018.05.018">Matminer: An open source toolkit for materials data mining</a>, Comput. Mater. Sci. 152, 60–69 (2018). <a href="https://hackingmaterials.lbl.gov/matminer/matminer.featurizers.composition.html">組成特徴量の定義</a>。</p>
   <p>[5] L. Ward et al., <a href="https://doi.org/10.1038/npjcompumats.2016.28">A general-purpose machine learning framework for predicting properties of inorganic materials</a>, npj Comput. Mater. 2, 16028 (2016).</p>
  </section>
 </section>
</template>
<style scoped>
.tc{--edge:var(--vp-c-divider);--ink:var(--vp-c-brand-1);line-height:1.75;margin-top:25px;font-size:15px}
.tc h2{font-size:21px;line-height:1.45;margin:8px 0;overflow-wrap:anywhere}
.tc a,.tc .link{color:var(--ink);text-decoration:underline;text-underline-offset:3px}
.tc button:disabled{opacity:.45;cursor:default}
.tc small{font-size:13px;color:var(--vp-c-text-2)}
.tabs,.filters,.pages{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.tabs{border-bottom:1px solid var(--edge);gap:8px 20px}
.tabs button{padding:9px 0 7px;color:var(--vp-c-text-2);border-bottom:3px solid transparent;font-weight:650}
.tabs button[aria-pressed=true]{border-color:currentColor;color:var(--ink)}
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
