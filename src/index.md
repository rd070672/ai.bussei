---
layout: home
pageClass: series-entrance
markdownStyles: false
title: AI | Bussei.jp
titleTemplate: false
description: 物性物理の論文、状態図、合金の磁性や強度、熱電・誘電特性の公開データを検索。機械学習による可視化とCSV出力に対応します。
hero:
  text: AI | Bussei.jp
  tagline: "物性と材料のデータベース<br>論文の動向と材料の特性をグラフで比較"
---
<script setup>
import Explorer from '../.vitepress/theme/Explorer.vue'
const sections = [
  ['論文と研究動向', [
    ["/benchmark","機械学習の検証結果","物性予測の精度と二次元マップの比較"],
    ["/papers","arXiv 論文マップ","研究分野ごとの投稿数と、論文同士のつながり"],
    ["/trends","研究動向と分野のつながり","10年間の投稿数と新しい研究テーマ"]
  ]],
  ['磁性と電気伝導', [
    ["/core","軟磁性材料の鉄損とB–H曲線","MagNet 15材種の実測値と鉄損予測"],
    ["/coatings","非晶質軟磁性複合材料の界面と鉄損","酸化物被覆による透磁率と損失の変化"],
    ["/ribbons","軟磁性薄帯の周波数特性","複素透磁率と磁気損失の比較"],
    ["/composites","Fe/MgO 圧粉磁心の保磁力","274件の実測値と機械学習による予測"],
    ["/magnets","永久磁石の候補探索","磁気分極・結晶磁気異方性と相安定性"],
    ["/heusler","ホイスラー合金の磁性","価電子数と磁気モーメントの関係"],
    ["/transport","磁気抵抗とホール効果","磁場掃引・2キャリアモデル・角度解析"]
  ]],
  ['合金と構造材料', [
    ["/phase","二元系状態図","1,233系の相境界と不変反応"],
    ["/glass","三元合金の非晶質形成","実験結果と近傍組成からの推定"],
    ["/glassmd","金属ガラスの局所構造","三次元原子配置と動径分布関数"],
    ["/steel","鋼の強度と延性","引張強さと伸びを両立する組成"],
    ["/process","鋼の加工・熱処理と機械特性","熱処理履歴・試験条件と原論文"],
    ["#database","無機結晶の弾性特性","第一原理計算に基づく類似材料の検索"]
  ]],
  ['分光・熱電・誘電特性', [
    ["/xanes","Fe・Mn K端のXANES","標準試料・主成分分析・線形結合"],
    ["/thermoelectric","熱電材料の性能指数","温度別の zT と出力因子"],
    ["/dielectric","無機結晶の誘電特性","比誘電率の電子成分とイオン成分"]
  ]]
]
</script>

<section class="bussei-frame explorer directory" id="catalog">
  <div class="heading"><h2>データ一覧</h2><a href="/local">手元のCSVを絞り込む →</a></div>
  <a class="ml-entry" href="/ml"><div><strong>材料データの機械学習</strong><span>収録データや手元のCSVで、物性予測とSHAP解析、PCA・t-SNE・UMAPを試せます。</span></div><b>解析を始める →</b></a>
  <section v-for="[field,links] in sections" :key="field" class="catalog-section">
    <h3>{{field}}</h3>
    <nav class="lab-list" :aria-label="field">
      <a v-for="[url,title,detail] in links" :key="url" :href="url">
        <strong>{{title}}</strong><span>{{detail}}</span>
      </a>
    </nav>
  </section>
</section>
<Explorer />
