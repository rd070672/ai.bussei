<script setup>
import {records,sampleForm,measurement} from './magnetostriction-public.mjs'
const form=defineModel('form'),protocol=defineModel('protocol')
const forms=[...new Set(records.map(sampleForm))]
const methods=[...new Set(records.map(measurement))]
</script>
<template>
 <label>試料形態<select v-model="form"><option value="">すべて</option><option v-for="s in forms" :key="s">{{s}}</option></select></label>
 <label>磁歪・磁気弾性の測定法<select v-model="protocol"><option value="">すべて</option><option v-for="s in methods" :key="s">{{s}}</option></select></label>
</template>
