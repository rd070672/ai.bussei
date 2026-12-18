<script setup>
import {computed} from 'vue'
import {range} from './atlas.mjs'
import Axes from './Axes.vue'
import {ticks} from './properties.mjs'
const p=defineProps({lines:{type:Array,default:()=>[]},dots:{type:Array,default:()=>[]},x:String,y:String,active:Array})
defineEmits(['choose'])
const extent=i=>computed(()=>range([...p.dots.map(r=>r[i]),...p.lines.flatMap(l=>l.points.map(r=>r[i])),p.active?.[i]]))
const xr=extent(0),yr=extent(1)
</script>
<template>
 <div class="legend" v-if="lines.length"><span v-for="l in lines" :key="l.title" :class="'group-'+l.color"><i/>{{l.title}}</span></div>
 <Axes :x="xr" :y="yr" :x-ticks="ticks(xr)" :y-ticks="ticks(yr)" :xlabel="x" :ylabel="y" v-slot="{sx,sy}">
  <polyline v-for="l in lines" :key="l.title" :class="'group-'+l.color" :points="l.points.map(r=>sx(r[0])+','+sy(r[1])).join(' ')" stroke="var(--point)" stroke-width="2.5" fill="none" stroke-linejoin="round"/>
  <circle v-for="(r,i) in dots" :key="i" class="plot-point" :class="'group-'+(r[3]||'A')" :cx="sx(r[0])" :cy="sy(r[1])" r="4.8" fill="var(--point)" opacity=".8" @click="$emit('choose',r[2])"><title>{{r[4]}}　{{r[0]}} / {{r[1]}}</title></circle>
  <circle v-if="active" :cx="sx(active[0])" :cy="sy(active[1])" r="9" stroke="currentColor" fill="none" stroke-width="2" pointer-events="none"/>
 </Axes>
</template>
