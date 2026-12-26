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

Ca(OH)2 のような丸括弧付きの組成式も入力できます。水和物の中点を含む式は、元素ごとに原子数を合計して入力します。例えば CuSO₄·5H₂O なら、酸素は 4 + 5 = 9 個、水素は 2 × 5 = 10 個なので、CuSO9H10 と入力します。元素の原子分率を cᵢ、組成平均を上線で表します。

- **S_mix**　理想配置エントロピー −R Σ cᵢ ln cᵢ（J mol⁻¹ K⁻¹、原子1 molあたり）。等原子比の二元系なら R ln 2 ≈ 5.76 J mol⁻¹ K⁻¹ です。組成だけを使った理想混合の値なので、同じ組成の規則相と不規則相を区別できません。
- **delta_cov**　共有結合半径の相対ばらつき 100 √[Σ cᵢ (1 − rᵢ / r̄)²]（%）。金属半径から得る値とは異なります。
- **delta_chi**　Pauling電気陰性度の標準偏差 √[Σ cᵢ (χᵢ − χ̄)²]
- **VEC**　元素ごとの価電子数の組成平均。遷移金属は族番号、主族元素は最外殻の価電子数で近似し、未定義の元素を含む場合は空欄です。化合物の酸化数や実際の電子密度を表す量ではありません。

## 追加指標と使い分け

統合版では、matminer の ElementProperty（Magpie）の 22 物性 × 6 統計量をブラウザで再計算し、基本欄と重なる平均 2 列は基本欄にまとめます。Magpie の統計量は補完済み元素表を使用し、基本欄の未報告値は欠測のままです。

- **質量・体積の不均一性**　mass_variance と volume_variance は Σcᵢ(1−Xᵢ/X̄)²。質量項は [Klemens 型の合金散乱モデル（式 3）](https://advanced.onlinelibrary.wiley.com/doi/10.1002/aelm.202200327)を単一副格子に適用した指標です。体積への適用は本サイトの拡張です。
- **元素物性のばらつき**　Tm_sd_K、moment_sd、valence_sd は融点・単体の磁気モーメント・価電子数の組成加重標準偏差。radius_chi_cov は Σcᵢ(rᵢ/r̄−1)(χᵢ−χ̄) です。
- **電子配置**　fraction_3d は Sc〜Zn、fraction_4f_series は La〜Lu の分率。d_holes_3d と d_filling_3d は Sc〜Zn だけを足した Σcᵢ(10−nᵢᵈ) と Σcᵢnᵢᵈ/10。moment_density は単体磁気モーメントの平均を平均原子体積で割った値です（μB/Å³）。
- **ランダム配置の対確率**　unlike_pair は 1−Σcᵢ²、FeCo_pair は 2cFe cCo、magnetic_p_pair は Fe・Co・Ni の合計分率と第13〜18族の合計分率の積の2倍です。規則化やサイト占有は考慮しません。

[ホイスラー合金の電子数と磁気モーメントの関係](https://arxiv.org/abs/cond-mat/0205129)は電子数に着目する動機です。追加した電子配置や対確率は仮説の検討用で、磁歪との高い相関を保証するものではありません。[磁歪の文献値で相関を調べる](/magnetostriction)

[matminer の Magpie 元素表](https://github.com/hackingmaterials/matminer/tree/main/src/matminer/utils/data_files/magpie_elementdata) の CovalentRadius と Electronegativity を使用しています。[利用条件](/magpie-license.txt) ・ [合金形成の指標について](https://www.mdpi.com/2076-3417/14/17/7576)

</template>
</ResearchPage>
