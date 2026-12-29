<script setup>
import {computed} from 'vue'
import {useData} from 'vitepress'

const {page}=useData()
const notes={
  'ml':['data/surrogate','サロゲートモデルの選び方','Choosing a surrogate model'],
  'pilot':['data/surrogate#optimization','予測の不確かさとベイズ最適化','Uncertainty and Bayesian optimization'],
  'inverse':['data/surrogate#optimization','合金の逆設計と候補の選び方','Inverse design and candidate selection'],
  'crystal-prediction':['calc/dft-surrogate','第一原理計算のサロゲートモデル','Surrogates for first-principles calculations'],
  'mlip':['calc/dft-surrogate#potential','機械学習ポテンシャルの検証','Validating machine learning potentials'],
  'core':['data/experimental-surrogate#core','鉄損の予測と未知材種での検証','Core loss and unseen materials'],
  'composites':['data/experimental-surrogate#coercivity','保磁力を5近傍法で予測する','Predicting coercivity with five nearest neighbors'],
  'magnetostriction':['data/experimental-surrogate#magnetostriction','磁歪の直接予測と間接予測','Direct and indirect predictions of magnetostriction'],
  'glass':['data/experimental-surrogate#glass','非晶質形成スコアの読み方','Interpreting glass formation scores'],
  'benchmark':['data/experimental-surrogate#validation','未知試料への予測精度の検証','Testing predictions on unseen samples']
}
const source=computed(()=>page.value.relativePath)
const entry=computed(()=>notes[source.value.replace(/^en\//,'').replace(/\.md$/,'')])
</script>

<template>
  <a v-if="entry" class="surrogate-note" :href="'https://notes.bussei.jp/'+entry[0]" target="_blank" rel="noopener">
    Notes · {{source.startsWith('en/')?entry[2]+' (Japanese)':entry[1]}} <span aria-hidden="true">↗</span>
  </a>
</template>

<style scoped>
.surrogate-note{display:inline-block;color:var(--vp-c-brand-1);font-size:14px;line-height:1.65;margin:0 0 14px;text-decoration:underline;text-underline-offset:3px}
</style>
