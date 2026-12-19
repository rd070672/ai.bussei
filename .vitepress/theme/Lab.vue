<script setup>
import StudyTrail from './StudyTrail.vue'
import {examples} from './directory.mjs'
import ResetButton from './ResetButton.vue'
import {shallowRef,ref,onMounted} from 'vue'
import {useData} from 'vitepress'
import {sources} from './research.mjs'
const {page}=useData()
const {name}=defineProps({name:String})
const data=shallowRef(null),failed=ref(false)
const source=sources[name]
const version=ref(0)
const periods=shallowRef([]),period=ref(0)
const hasFile=ref(false)
function restore(){
 hasFile.value=false
 version.value++
}
function checkFile(event){
 if(event.target.type==='file')hasFile.value=!!event.target.files?.length
}
async function load(){
 const selected=period.value
 failed.value=false
 if(name==='local'||name==='ml'){data.value=[];return}
 try{
  if(name==='papers'&&!periods.value.length){
   const list=await fetch('/data/paper-periods.json')
   if(list.ok)periods.value=await list.json()
  }
  const path=periods.value[selected]?.path||((name==='trends'?'papers':name)+'.json')
  const response=await fetch('/data/'+path)
  if(!response.ok)throw Error('fetch')
  const rows=await response.json()
  if(!rows.length)throw Error('empty')
  if(period.value===selected)data.value=rows
 }catch{if(period.value===selected)failed.value=true}
}
function switchPeriod(i){period.value=i;data.value=null;restore();load()}
onMounted(load)
</script>
<template>
 <main class="bussei-frame explorer lab" :class="'lab-'+name">
  <StudyTrail :name="name" :title="page.title"/>
  <header class="heading"><div><h1>{{page.title}}</h1><p>{{page.description}}</p></div>
   <ResetButton v-if="data" @reset="restore"
     :confirm-reset="hasFile ? '読み込んだCSVを画面から外します。元のファイルは変更されません。初期状態に戻しますか？' : ''" />
  </header>
  <nav v-if="periods.length>1" class="controls" aria-label="論文マップの収録期間">
   <button v-for="(p,i) in periods" :key="p.path" :aria-pressed="period===i" :class="period===i?'export':'secondary'" @click="switchPeriod(i)">{{p.from}} ～ {{p.to}}</button>
  </nav>
  <p v-if="failed" class="empty" role="alert">データを取得できませんでした。<button class="link" @click="load">再試行</button></p>
  <div v-else-if="data" :key="version" @change="checkFile"><slot :data="data"/></div>
  <p v-else class="empty" role="status">データを読み込んでいます…</p>
  <footer class="references">
   <p v-if="source">出典　<a :href="source[1].startsWith('10.')?'https://doi.org/'+source[1]:name==='papers'?'https://info.arxiv.org/help/api/tou.html':source[1]">{{source[0]}}</a> · <a :href="source[2]">{{['trends','papers'].includes(name)?'CC0 1.0':source[2].endsWith('license.txt')?'MIT':'CC BY 4.0'}}</a>　収録範囲、加工内容、引用文献は<a :href="'/about#'+(['core','magnets','xanes','glassmd','coatings','process','transport','trends'].includes(name)?name:'datasets')">データの出典</a>をご覧ください。</p>
   <nav>
    <a href="/#catalog">← データベースに戻る</a>
    <template v-if="name==='ml'">
     <a href="/pilot">機械学習の解析例を見る →</a>
     <a href="/benchmark">データ別の精度を確認する →</a>
    </template>
    <template v-else-if="name!=='local'">
     <a :href="'/ml?data='+name">収録データの標準設定で解析 →</a>
     <a v-for="[key,title] in examples.filter(e=>e[3]===name)" :key="key" :href="'/pilot?view='+key">{{title}}の例 →</a>
     <a href="/local">手元のCSVを使う →</a>
    </template>
   </nav>
  </footer>
 </main>
</template>
