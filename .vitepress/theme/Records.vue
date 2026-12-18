<script setup>
import {ref,watch} from 'vue'
const p=defineProps({rows:Array,cols:Array,current:Array})
defineEmits(['choose'])
const n=ref(20)
watch(()=>p.rows,()=>n.value=20)
</script>
<template>
 <section class="listing">
  <h3>データ一覧　{{rows.length.toLocaleString()}} 件</h3>
  <div class="scrolltable">
   <table><thead><tr><th v-for="[k,label] in cols" :key="k">{{label}}</th></tr></thead>
    <tbody><tr v-for="(r,i) in rows.slice(0,n)" :key="i" :style="r===current?'background:var(--wash)':''">
     <td v-for="([k],j) in cols" :key="k"><button v-if="!j" class="text-btn" @click="$emit('choose',r)">{{r[k]}}</button><template v-else>{{r[k]??'—'}}</template></td>
    </tr></tbody></table>
  </div>
  <button v-if="n<rows.length" class="secondary" @click="n+=50">さらに表示</button>
 </section>
</template>
