---
layout: page
sidebar: false
aside: false
title: 遷移金属ダイカルコゲナイドの探索
description: MX₂ の単層42組成・67件とバルク44組成・118件を収録。化学式を保ったまま計算対象を切り替え、層厚、バンドギャップ、剥離エネルギーを比較できます。
markdownStyles: false
---
<script setup>
import ResearchPage from '../.vitepress/theme/ResearchPage.vue'
import StructureFamily from '../.vitepress/theme/StructureFamily.vue'
import data from '../.vitepress/theme/tmd.json'
import bulkData from '../.vitepress/theme/tmd-bulk.json'
import {ref} from 'vue'
const bulk=ref(false),query=ref('')
</script>

<ResearchPage>
<template #source>

出典　[JARVIS-DFT 2D v8](https://doi.org/10.6084/m9.figshare.6815705.v8) ・ [3D v11](https://doi.org/10.6084/m9.figshare.6815699.v11)　第一原理計算値　[収録条件と加工内容](#source)

</template>
<div class="row" role="group" aria-label="計算対象">
 <button class="secondary" :aria-pressed="!bulk" @click="bulk=false">単層　{{data.length}} 件</button>
 <button class="secondary" :aria-pressed="bulk" @click="bulk=true">バルク　{{bulkData.length}} 件</button>
</div>
<StructureFamily name="tmd" :key="String(bulk)" :bulk="bulk" :data="bulk?bulkData:data" :query="query" @query="query=$event" />
<template #notes>

## MoS₂ の単層とバルクを比べる

化学式に **MoS₂** を入力すると、単層 1H 型のギャップは 1.658 eV（JVASP-664）です。「バルク」に切り替え、構造型を 2H に絞ると、3件のギャップは 0.920～0.958 eV です。3R 型は 0.955 eV（JVASP-51）です。1T 型も含めると配位の違いも加わるため、層数の効果を調べる際は構造型も確認してください。切り替え時には検索語だけを引き継ぎます。

## 収録条件と加工内容 {#source}

K. Choudhary, [JARVIS-DFT 2D v8](https://doi.org/10.6084/m9.figshare.6815705.v8)（2022年12月12日版）と [3D v11](https://doi.org/10.6084/m9.figshare.6815699.v11)（2025年9月24日版）を加工しました。いずれも [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) です。JARVIS ID から原資料を参照できます。[データベースの解説](https://doi.org/10.1038/s41524-020-00440-1)

- M が遷移金属、X が S、Se、Te のいずれかである二元系を対象としました。単層は 1H（187）・1T（164）、バルクは 1T（164）・2H（194）・3R（160）です。括弧内は空間群番号です。歪んだ 1T′ 型や混晶は対象外です。
- [X の八面体配位と三角柱配位](https://doi.org/10.1038/ncomms15224)を区別するため、周期境界下で各 M の上下に X が3個ずつあることを確認しました。第7近接距離が第6近接距離の 1.1 倍を超え、170°を超える対向結合が全方向にあるものを 1T、ないものを H 型または 3R の候補としました。
- 層厚は上下の X 面の距離です。バルクは原表で 2D-bulk に分類され、M 面の間隔が層厚を超え 9 Å 未満のものに限定しました。M 面の間隔は式単位当たりの体積を面内の原始格子面積で割った値、層間の X 面間隔はそこから層厚を引いた値です。
- ギャップは optB88-vdW 計算値です。剥離エネルギーは原子当たりで、単層43件、バルク36件に収録されています。単層とバルクで同じ剥離過程に由来する値があるため、別々に集計します。

## 集計とCSVの読み方

同じ組成でも構造や計算条件が異なれば別の行として集計します。散布図と平均には、両軸の値がそろった行だけを使います。そのため、縦軸の項目を変えると、欠測の有無によって横軸の平均も変わることがあります。相関係数は、対象が3行以上あり、両軸の値にそれぞればらつきがある場合に表示します。表は見出しで並べ替えられます。CSV には絞り込み後の全行と出典が入ります。欠測は表では「—」、CSV では空欄とし、ゼロと区別します。

バルクの計算結果では、選択した JARVIS ID の結晶構造を Tools の結晶構造ビューア、粉末 XRD、電子回折・TEM に引き継げます。回折面の指数は JARVIS の計算セルを基準に表示します。文献の指数と異なる場合は、結晶軸の取り方を確認し、同じ面間隔の反射を比較してください。

関連ページ　[二次元材料の探索](/layered) ・ [層状材料の一覧](/#layered-materials)

</template>
</ResearchPage>

<style scoped>
.secondary[aria-pressed=true]{border-color:var(--accent);color:var(--accent-ink);background:var(--vp-c-brand-soft)}
</style>
