<script setup>
import {computed} from 'vue'
import {useData} from 'vitepress'

const {page}=useData()
const props=defineProps({topic:String})
const notes={
 "ml": ["data/prediction-check","散布図・残差図と学習曲線の読み方","Reading prediction, error and learning curves"],
 "pilot-compare": ["data/prediction-check#compare","モデルの自動比較と評価の手順","Comparing models on unseen samples"],
 "pilot-glass": ["data/prediction-range#glass","三元組成図と未知の合金系での検証","Ternary maps and unseen alloy systems"],
 "pilot-bayes": ["data/surrogate#optimization","予測の不確かさとベイズ最適化","Uncertainty and Bayesian optimization"],
 "pilot-pareto": ["data/prediction-range#pareto","パレート最適な候補の選び方","Selecting Pareto candidates"],
 "steel": ["data/prediction-check#steel","鋼の強度と延性を評価する","Evaluating strength and ductility"],
 "properties": ["data/prediction-range#properties","物性の絞り込みと適用範囲","Filtering data and checking validity"],
 "generation": ["data/crystal-screening","生成構造の比較と候補の検証","Comparing and validating generated structures"],
 "magnetostriction": ["data/physics-correction","磁歪の直接予測と物理モデルの補正","Magnetostriction and physical models"],
 "descriptors": ["data/prediction-range#descriptors","組成の記述子と予測の限界","Descriptors and limits of prediction"],
 "local": ["data/prediction-check#csv","手元の表で予測を検証する","Checking predictions from a local table"],
 "inverse": ["data/surrogate#optimization","合金の逆設計と候補の選び方","Inverse design and candidate selection"],
 "crystal-prediction": ["calc/dft-surrogate","第一原理計算のサロゲートモデル","Surrogates for first-principles calculations"],
 "mlip": ["calc/dft-surrogate#potential","機械学習ポテンシャルの検証","Validating machine learning potentials"],
 "core": ["data/experimental-surrogate#core","鉄損の予測と未知材種での検証","Core loss and unseen materials"],
 "composites": ["data/experimental-surrogate#coercivity","保磁力を5近傍法で予測する","Predicting coercivity with five nearest neighbors"],
 "glass": ["data/experimental-surrogate#glass","非晶質形成スコアの読み方","Interpreting glass formation scores"],
 "benchmark": ["data/experimental-surrogate#validation","未知試料への予測精度の検証","Testing predictions on unseen samples"]
}
const source=computed(()=>page.value.relativePath)
const entry=computed(()=>notes[props.topic||source.value.replace(/^en\//,'').replace(/\.md$/,'')])
</script>

<template>
  <a v-if="entry" class="tool-note" :href="'https://notes.bussei.jp/'+entry[0]" target="_blank" rel="noopener">
    Notes · {{source.startsWith('en/')?entry[2]+' (Japanese)':entry[1]}} <span aria-hidden="true">↗</span>
  </a>
</template>

<style scoped>
.tool-note{display:inline-block;color:var(--vp-c-brand-1);font-size:14px;line-height:1.65;margin:0 0 14px;text-decoration:underline;text-underline-offset:3px}
</style>
