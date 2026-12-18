---
layout: home
pageClass: series-entrance
markdownStyles: false
title: AI | Bussei.jp
titleTemplate: false
description: 物性物理の論文、合金の状態図、軟磁性材料の実験データを検索。機械学習による可視化とCSV出力に対応します。
hero:
  text: AI | Bussei.jp
  tagline: "物性と材料のデータベース<br>論文の動向と材料の特性をグラフで比較"
---
<script setup>
import Explorer from '../.vitepress/theme/Explorer.vue'
const links=[
 ['/papers','arXiv 論文マップ','研究分野ごとの投稿数と、論文同士のつながり'],
 ['/phase','二元系状態図','1,233系の相境界と不変反応'],
 ['/glass','三元合金の非晶質形成','実験結果と近傍組成からの推定'],
 ['/composites','Fe/MgO 圧粉磁心の保磁力','274件の実測値と機械学習による予測'],
 ['/ribbons','軟磁性薄帯の周波数特性','複素透磁率と磁気損失の比較'],
 ['#database','無機結晶の弾性特性','第一原理計算に基づく類似材料の検索']
]
</script>

<section class="bussei-frame explorer directory" id="catalog">
  <div class="heading"><h2>データ一覧</h2><a href="/local">手元のCSVを絞り込む →</a></div>
  <nav class="lab-list" aria-label="論文と材料データ">
    <a v-for="[url,title,detail] in links" :key="url" :href="url">
      <strong>{{title}}</strong><span>{{detail}}</span>
    </a>
  </nav>
</section>
<Explorer />
