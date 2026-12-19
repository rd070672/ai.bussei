---
layout: page
markdownStyles: false
title: 材料記述子の自動生成
description: 化学組成を原子分率に換算し、理想混合エントロピー、半径差、電気陰性度差、価電子濃度などを一括計算します。
---
<script setup>
import ResearchPage from '../.vitepress/theme/ResearchPage.vue'
import Descriptors from '../.vitepress/theme/Descriptors.vue'
</script>

<ResearchPage>
<template #source>

出典　[matminer, Magpie 元素データ](https://github.com/hackingmaterials/matminer/tree/main/src/matminer/utils/data_files/magpie_elementdata) ・ [合金形成の指標と計算式](https://www.mdpi.com/2076-3417/14/17/7576)

</template>
<Descriptors />
<template #notes>

## 記述子の定義

括弧や水和物の中点を含む式は展開してから入力してください。元素の原子分率を cᵢ、組成平均を上線で表します。

- **S_mix**　理想配置エントロピー −R Σ cᵢ ln cᵢ（J mol⁻¹ K⁻¹）
- **delta_cov**　共有結合半径の相対ばらつき 100 √[Σ cᵢ (1 − rᵢ / r̄)²]（%）。金属半径から得る値とは異なります。
- **delta_chi**　Pauling電気陰性度の標準偏差 √[Σ cᵢ (χᵢ − χ̄)²]
- **VEC**　元素ごとの価電子数の組成平均。遷移金属は族番号、主族元素は最外殻の価電子数で近似し、未定義の元素を含む場合は空欄です。化合物の酸化数や実際の電子密度を表す量ではありません。

[matminer の Magpie 元素表](https://github.com/hackingmaterials/matminer/tree/main/src/matminer/utils/data_files/magpie_elementdata) の CovalentRadius と Electronegativity を使用しています。[利用条件](/magpie-license.txt) ・ [合金形成の指標について](https://www.mdpi.com/2076-3417/14/17/7576)

</template>
</ResearchPage>
