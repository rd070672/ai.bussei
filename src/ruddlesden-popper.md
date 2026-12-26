---
layout: page
sidebar: false
aside: false
title: Ruddlesden–Popper相の探索
description: 正方晶の層状ペロブスカイト酸化物55組成・75件を収録。A・B サイトと層数 n を指定し、酸素八面体の形状、格子定数、バンドギャップを比較できます。
markdownStyles: false
---
<script setup>
import ResearchPage from '../.vitepress/theme/ResearchPage.vue'
import StructureFamily from '../.vitepress/theme/StructureFamily.vue'
import data from '../.vitepress/theme/ruddlesden-popper.json'
</script>

<ResearchPage>
<template #source>

出典　[JARVIS-DFT 3D v11](https://doi.org/10.6084/m9.figshare.6815699.v11)　第一原理計算値　[収録条件と加工内容](#source)

</template>
<StructureFamily name="ruddlesden-popper" :data="data" />
<template #notes>

## チタン酸ストロンチウム系で層数を比較する

**A に Sr、B に Ti** を指定し、横軸を格子定数 c に変更してください。Sr₂TiO₄、Sr₃Ti₂O₇、Sr₄Ti₃O₁₀ は n が1から3に増えると、c が約 12.65、20.45、28.30 Å と増加します。初期の横軸は頂点方向と面内の B–O 距離の比です。1を超えると酸素八面体が積層方向に伸びていることを示します。

## 収録条件と加工内容 {#source}

K. Choudhary, [JARVIS-DFT 3D v11](https://doi.org/10.6084/m9.figshare.6815699.v11) の2025年9月24日版（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）から抽出しました。個々の計算は JARVIS ID で追跡できます。[データベースの解説](https://doi.org/10.1038/s41524-020-00440-1)

- [Ruddlesden–Popper 系列の層構造](https://www.sciencedirect.com/science/article/pii/S0272884213008389)を参考に、正方晶 I4/mmm（139）の三元酸化物 A<sub>n+1</sub>B<sub>n</sub>O<sub>3n+1</sub> を選びました。n は岩塩型の AO 二重層に挟まれたペロブスカイト層の数です。n = 1 が64件、n = 2 が9件、n = 3 が2件です。八面体が回転した低対称相、混合占有系、ハライドは含みません。
- 原始セルに1式単位があり、積層方向への座標投影から AO 二重層と n 枚の BO₂ 面を確認できる構造を採用しました。全 B サイトで最近接の酸素6個が面内4個と頂点2個に分かれ、各結合に170°を超える対向結合があり、第7近接距離が第6近接距離の 1.1 倍を超えることを条件としました。
- 面内と頂点の B–O 距離はそれぞれ全 B サイトで平均しました。格子定数 c は原始セルの体積の2倍を面内格子定数 a の二乗で割った正方晶の慣用セルの値です。ギャップは optB88-vdW 計算値です。形成エネルギーだけでは合成可能性を判断できません。

## 集計とCSVの読み方

同じ組成でも構造や計算条件が異なれば別の行として集計します。散布図と平均には、両軸の値がそろった行だけを使います。そのため、縦軸の項目を変えると、欠測の有無によって横軸の平均も変わることがあります。相関係数は、対象が3行以上あり、両軸の値にそれぞればらつきがある場合に表示します。表は見出しで並べ替えられます。CSV には絞り込み後の全行と出典が入ります。欠測は表では「—」、CSV では空欄とし、ゼロと区別します。

バルクの計算結果では、選択した JARVIS ID の結晶構造を Tools の結晶構造ビューア、粉末 XRD、電子回折・TEM に引き継げます。回折面の指数は JARVIS の計算セルを基準に表示します。文献の指数と異なる場合は、結晶軸の取り方を確認し、同じ面間隔の反射を比較してください。

関連ページ　[デラフォサイト型酸化物の探索](/delafossite) ・ [層状材料の一覧](/#layered-materials)

</template>
</ResearchPage>
