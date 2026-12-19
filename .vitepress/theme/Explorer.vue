<script setup>
import References from './References.vue'
import StudyTrail from './StudyTrail.vue'
import MlLink from './MlLink.vue'
import {parseCsv} from './local-csv.mjs'
import ResetButton from './ResetButton.vue'
import { ref, shallowRef, computed, onMounted, nextTick, watch } from 'vue'
import Scatter from './Scatter.vue'
import { fields, matches, csv, system, number, neighbors } from './materials.mjs'

const db=shallowRef(null),failed=ref(false),term=ref(''),crystal=ref(''),group=ref('')
const selectedId=ref('mp-13')
const sortKey=ref('material_id'),ascending=ref(true),page=ref(0)
const detail=ref(null),table=ref(null)
const size=12
const groups=['A','B','C','D']
const available=computed(()=>db.value?.records||[])
const systems=computed(()=>[...new Set(available.value.map(row=>system(row.space_group)))])
const filtered=computed(()=>available.value.filter(r=> (!crystal.value || system(r.space_group)===crystal.value)
   && (!group.value || r.cluster===group.value) && matches(r,term.value)))
const results=computed(()=>{
  const val=r=>sortKey.value==='material_id'? Number(r.material_id.slice(3)):r[sortKey.value]
  return filtered.value.slice().sort((a,b)=> (ascending.value?1:-1)*(val(a)-val(b)))
})
const picked=computed(()=>filtered.value.find(r=>r.material_id===selectedId.value)||filtered.value[0])
const nearby=computed(()=>picked.value?neighbors(picked.value,db.value):[])
const shown=computed(()=>results.value.slice(page.value*size,(page.value+1)*size))
const pages=computed(()=>Math.ceil(results.value.length/size))
const hidden=computed(()=>term.value||crystal.value||group.value)
watch([term,crystal,group,sortKey,ascending],()=>{page.value=0})
async function load(){
  failed.value=false
  try{
    const response=await fetch('/data/elastic.json')
    if(!response.ok) throw Error('data')
    const payload=await response.json()
    if(!payload.records?.length||!payload.std) throw Error('empty')
    db.value=payload
  }catch {failed.value=true}
}
onMounted(load)
const version=ref(0)
function restore() {
  reset()
  selectedId.value='mp-13'
  sortKey.value='material_id'
  ascending.value=true
  page.value=0
  version.value++
}
function reset() {
  term.value=''; crystal.value=''; group.value=''
}
function select(row,origin) {
  if(!filtered.value.includes(row)) reset()
  selectedId.value=row.material_id
  nextTick(()=>{
    if(origin!=='table') page.value=Math.max(0,Math.floor(results.value.indexOf(row)/size))
    if(origin==='table'||(origin==='plot'&&window.innerWidth<960))
      detail.value?.scrollIntoView({block:'start',behavior:'instant'})
  })
}
function changePage(step) {
  page.value=Math.min(Math.max(0,page.value+step),pages.value-1)
  table.value?.scrollIntoView({block:'start',behavior:'instant'})
}
function download() {
  const blob=new Blob([csv(results.value)],{type:'text/csv;charset=utf-8'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='bussei-elastic-'+results.value.length+'.csv'
  document.body.appendChild(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
function analyze(send){
 const [headers,...rows]=parseCsv(csv(results.value))
 send('elastic',headers,rows)
}
</script>

<template>
  <main class="bussei-frame explorer" id="database">
    <StudyTrail name="elastic" title="無機結晶の弾性特性"/>
    <header class="heading">
      <div>
        <h1 class="elastic-title">無機結晶の弾性特性</h1>
        <p>第一原理計算（DFT）による1,181件のデータ
          <a href="/about#rights">出典と利用条件</a></p>
      </div>
      <div class="row">
      <ResetButton v-if="db" @reset="restore" />
      <button type="button" class="export" :disabled="!results.length" @click="download">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
          <path d="M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5"/>
        </svg>検索結果をCSVで保存
      </button>
      <MlLink :output="analyze" :disabled="!results.length"/>
      </div>
    </header>
    <References :entries="['elastic']" details/>
    <p v-if="failed" role="alert">データを読み込めませんでした。<button class="link" @click="load">再読み込み</button></p>
    <p v-else-if="!db" role="status">データを読み込んでいます…</p>
    <template v-else>
      <div class="controls">
        <label class="search">
          <svg width="19" height="19" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
          <input type="search" v-model="term" aria-label="元素、組成式、材料IDで検索" placeholder="元素・組成式・材料ID　例　Fe Si、SiC、mp-13" autocomplete="off" autocapitalize="off" spellcheck="false">
        </label>
        <select v-model="crystal" aria-label="結晶系">
          <option value="">すべての結晶系</option>
          <option v-for="s in systems" :key="s">{{s}}</option>
        </select>
        <select v-model="group" aria-label="クラスタ">
          <option value="">すべてのクラスタ</option>
          <option v-for="c in groups" :key="c" :value="c">クラスタ {{c}}</option>
        </select>
        <div class="count"><strong role="status">{{results.length.toLocaleString('ja-JP')}} 件</strong>
          <button type="button" class="link" @click="reset" :disabled="!hidden">絞り込みを解除</button>
        </div>
      </div>

      <div v-if="!results.length" class="empty">
        <h3>条件に合う材料がありません。</h3>
        <p>複数の元素を含む材料は、「Fe Si」のように空白で区切って検索できます。</p>
        <button type="button" class="link" @click="reset">全件を表示</button>
      </div>
      <template v-else>
        <div class="workspace">
          <section class="chart" aria-labelledby="graph">
            <div class="row">
              <h3 id="graph">物性値の比較</h3>
              <a href="/about#fields">物理量と単位</a>
            </div>
            <Scatter :key="version" :rows="filtered" :selected="picked" @choose="row=>select(row,'plot')" />
            <div class="legend">
              <span>クラスタ</span>
              <button v-for="c in groups" :class="'group-'+c" :key="c" @click="group=group===c?'':c"
                :aria-pressed="group===c" :aria-label="'クラスタ '+c+' で絞り込み'">
                <i></i>{{c}}
              </button>
              <a href="/about#model">分類の方法</a>
            </div>
            <p class="hint">散布図の点か一覧の組成式を選ぶと、物性値と類似材料を確認できます。</p>
          </section>

          <aside ref="detail" class="detail" aria-label="選択した材料">
            <div class="row">
              <h3 class="formula">{{picked.formula}}</h3>
              <a :href="'https://next-gen.materialsproject.org/materials/'+picked.material_id"
                title="Materials Project の材料ページ">{{picked.material_id}} ↗</a>
            </div>
            <p class="identity">{{system(picked.space_group)}} · 空間群 {{picked.space_group}}
              <span :class="'group-'+picked.cluster"><i></i>クラスタ {{picked.cluster}}</span>
            </p>
            <dl>
              <div v-for="([title,unit],key) in fields" :key="key">
                <dt>{{title}}</dt><dd>{{number(picked[key])}} {{unit}}</dd>
              </div>
            </dl>
            <div class="row">
              <h4>物性の近い材料</h4>
              <a href="/about#model">距離の定義</a>
            </div>
            <p class="hint">全件から検索。距離が小さいほど類似します。</p>
            <ul>
              <li v-for="item in nearby" :key="item.record.material_id">
                <button @click="select(item.record,'related')">
                  <b>{{item.record.formula}}</b><span>{{item.record.material_id}}</span>
                  <span>{{item.distance.toFixed(3)}} <span aria-hidden="true">→</span></span>
                </button>
              </li>
            </ul>
            <p class="hint" v-if="hidden">条件外の材料を選ぶと絞り込みを解除します。</p>
          </aside>
        </div>

        <section ref="table" aria-labelledby="materials" class="listing">
          <div class="row">
            <h3 id="materials">材料一覧</h3>
            <div class="sort">
              <select v-model="sortKey" aria-label="並べ替え">
                <option value="material_id">材料ID</option>
                <option v-for="(value,key) in fields" :key="key" :value="key">{{value[0]}}</option>
              </select>
              <button type="button" class="link" @click="ascending=!ascending">{{ascending?'昇順 ↑':'降順 ↓'}}</button>
            </div>
          </div>
          <div class="scrolltable" role="region" aria-label="材料と物性値の比較表" tabindex="0">
            <table>
              <thead><tr><th scope="col">組成式</th><th scope="col">材料ID</th><th scope="col">結晶系</th><th scope="col">空間群</th>
                <th scope="col">K (GPa)</th><th scope="col">G (GPa)</th><th scope="col">E (GPa)</th>
                <th scope="col">ν</th><th scope="col">Aᵁ</th><th scope="col">V (Å³/原子)</th><th scope="col">クラスタ</th>
              </tr></thead>
              <tbody>
                <tr v-for="r in shown" :key="r.material_id" :class="{active:picked===r}">
                  <th scope="row"><button class="link" @click="select(r,'table')" :aria-label="r.formula+' '+r.material_id+' を選択'">{{r.formula}}</button></th>
                  <td>{{r.material_id}}</td><td>{{system(r.space_group)}}</td><td>{{r.space_group}}</td>
                  <td v-for="key in Object.keys(fields)" :key="key">{{number(r[key])}}</td>
                  <td :class="'group-'+r.cluster"><i></i>{{r.cluster}}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="pager">
            <button @click="changePage(-1)" :disabled="page===0">← 前へ</button>
            <span>{{page+1}} / {{pages}}</span>
            <button @click="changePage(1)" :disabled="page+1===pages">次へ →</button>
          </div>
        </section>
      </template>
    </template>
    <footer class="references">
      <h3>データと関連資料</h3>
      <p>de Jong らによる無機結晶の弾性特性の計算結果を使用しています。ヤング率とクラスタは本サイトで算出しました。</p>
      <p><a href="/about">このサイトについて</a> · <a href="/data/elastic.csv" download>全件のCSV</a> · <a href="/data/elastic.json" download>全件のJSON</a></p>
      <nav aria-label="関連コンテンツ">
        <a href="https://review.bussei.jp/topic/2605/2026-05-17_hea-electron-density-ml">高エントロピー合金の物性予測 ↗</a>
        <a href="https://notes.bussei.jp/calc/elastic-constant">弾性定数の導出 ↗</a>
        <a href="https://tools.bussei.jp/tools/film-stress">薄膜応力と基板の反り ↗</a>
      </nav>
    </footer>
  </main>
</template>
<style scoped>
.elastic-title{font-size:clamp(23px,2.6vw,34px);line-height:1.45;font-weight:700}
</style>
