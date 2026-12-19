import {citeReport} from './report-citations.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {catalog} from '../.vitepress/theme/ml-data.mjs'
import {variants} from '../.vitepress/theme/ml-variants.mjs'
import {seeds} from './trial-regression.mjs'
const [dir,day]=process.argv.slice(2)
assert(dir&&/^\d{4}-\d{2}-\d{2}$/.test(day),'node scripts/trial-report.mjs CACHE YYYY-MM-DD')
const load=(kind,k)=>JSON.parse(readFileSync(join(dir,kind+'-'+k+'.json')))
const median=a=>a.slice().sort((x,y)=>x-y)[2]
const n=v=>v.toLocaleString('ja-JP')
const f=v=>v.toFixed(3)
const pct=v=>(v*100).toFixed(1)
const range=a=>Math.min(...a).toFixed(2)+' 〜 '+Math.max(...a).toFixed(2)
const maps=[],reg=[],more=[],small=[]
const rows=[['dataset','label','method','variant','target','n_source_table','n_valid','n_used','n_train','n_test','group','seed','max_depth','parameter','k_eval','neighbor_overlap','PC1_PC2_fraction','r2','mae','rmse','baseline_mae','top1','mean_abs_SHAP_1','top2','mean_abs_SHAP_2','top3','mean_abs_SHAP_3','max_SHAP_error','features','input_sha256']]
let forecasts=0,worst=0
for(const [key,title] of Object.entries(catalog)){
 if(key==='xafs')continue // keep the original 19 benchmark tasks reproducible
 const a=load('maps',key),b=load('rf',key)
 assert.equal(a.hash,b.hash)
 assert.deepEqual(a.features,b.features)
 assert.equal(a.metrics.length,5)
 const url=method=>'['+title+'](/ml?data='+key+'&method='+method+')'
 const prefix=[key,title],sample=[a.target,a.rows,a.n]
 const [p,u,v,t,s]=a.metrics
 maps.push('| '+[url('pca'),n(a.common),pct(p.score),pct(u.score)+' / '+pct(v.score),pct(t.score)+' / '+pct(s.score),pct(p.variance)].join(' | ')+' |')
 const names=a.features.filter((_,i)=>!a.omitted?.includes(i)).join('|')
 for(const [i,m] of a.metrics.entries()){
  assert(Number.isFinite(m.score)&&m.score>=0&&m.score<=1.00000001)
  rows.push([...prefix,m.method,i===2||i===4?'alternative':'default',...sample,a.common,'','','',42,'',m.param,a.k,m.score,m.variance,...Array(11).fill(''),names,a.hash])
 }
 if(a.n<20){
  assert.equal(b.reason,'n<20')
  small.push(title+'（'+a.n+'行）')
  continue
 }
 function collect(j,depth,variant){
  const z=j.scores.filter(r=>r.maxDepth===depth)
  assert.deepEqual(z.map(r=>r.seed),seeds)
  for(const r of z){
   assert(Number.isFinite(r.r2)&&Number.isFinite(r.mae))
   forecasts+=r.test;worst=Math.max(worst,r.discrepancy)
   const top=r.top.flat()
   while(top.length<6)top.push('')
   rows.push([...prefix,'rf',variant,...sample,r.train+r.test,r.train,r.test,j.group||b.group,r.seed,depth,'','','','',r.r2,r.mae,r.rmse,r.naive,...top,r.discrepancy,j.features.join('|'),a.hash])
  }
  const values=z.map(r=>r.r2)
  return {r:f(median(values)),range:range(values),mae:Number(median(z.map(r=>r.mae)).toPrecision(4)),win:z.filter(r=>r.mae<r.naive).length}
 }
 const base=collect(b,8,'default'),shallow=collect(b,5,'shallow')
 reg.push('| '+[url('rf'),n(Math.min(5000,a.n)),base.r,base.range,shallow.r,base.mae,base.win+'/5'].join(' | ')+' |')
 if(Object.hasOwn(variants,key)){
  const j=load('extra',key),extra=collect(j,8,'extra')
  more.push('| '+[url('rf'),j.label,base.r,extra.r,extra.range].join(' | ')+' |')
 }
}
for(const r of rows)assert.equal(r.length,rows[0].length)
const csv=rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
writeFileSync('src/public/ml-trials.csv','\ufeff'+csv+'\r\n')
const total=rows.filter(r=>r[2]==='rf').length
const page=[
 '---','title: 材料データの機械学習を検証する','description: 物性の予測精度と、PCA・UMAP・t-SNEで近い試料がどの程度近くに残るかを比較します。','---',
 '# 材料データの機械学習を検証する',
 day+' 集計　｜　[試行別の結果をCSVで保存](/ml-trials.csv)　｜　[自分のデータで試す](/ml)',
 '同じ材料で測定条件を変える場合と、初めて使う材料に予測を適用する場合では、評価の方法が異なります。ここでは、説明変数や評価用の試料を変えたとき、予測の誤差がどれだけ変わるかを調べました。表のデータ名から解析画面を開けます。',
 '## 条件を変えるとどうなるか',
 '共通の5通りのシード値、木の最大深さ8で比較しました。R² は5回の中央値です。解析画面の「条件を変えて再計算」で標準条件と変更後を切り替えられます。',
 ['| データ | 変更内容 | 標準 R² | 変更後 R² | 変更後の範囲 |','|---|---|---:|---:|---:|',...more].join('\n'),
 '磁心の鉄損では材種を、磁気輸送では整数に丸めた測定温度をグループとして分け、未学習のグループを評価します。金属ガラスは平均配位数を入力から外し、同じ冷却・焼鈍条件をまとめています。後者は2条件を同時に変更したため、個別の効果は切り分けられません。',
 '鋼の試験温度は0°C未満、0〜40°C、40°C超〜400°C、400°C超〜800°C、800°C超、不明の6区分です。RT・ambient・room temperature は0〜40°Cに分類しました。誘電率には結晶系と14元素、相図には12元素の有無を加えました。各列名はCSVを参照してください。',
 '## ランダムフォレストとSHAP',
 '1行は1測定、試料状態、構造、論文などに対応します。標準設定で深さ8と5を比較しました。範囲と平均絶対誤差（MAE）は深さ8の値です。最後の列は学習データの平均値で予測する場合よりMAEが小さかった回数です。',
 ['| データ | 使用行数 | R² 深さ8 | R² の範囲 | R² 深さ5 | MAE | 平均値より良好 |','|---|---:|---:|---:|---:|---:|---:|',...reg].join('\n'),
 'シード値は '+seeds.join('、')+'。各回で約2割のグループを評価用に分けます。最大5,000行の抽出もシード値で変わります。同じ組成式・合金系・論文・測定ファイルや同一の説明変数をまとめ、評価用の値を学習から外しました。5回の反復は独立した外部検証ではありません。',
 'R² が負のときは、評価用の平均値に対する二乗誤差より予測の二乗誤差が大きくなっています。MAEは目的変数と同じ単位です。三元合金は完全非晶質かどうかの0・1、論文は登録分野数を回帰した探索例です。分類正解率を示す値ではありません。',
 '全'+total+'回の回帰で延べ'+n(forecasts)+'件を評価しました。基準値と各変数のSHAP値の和を予測値と照合し、差の絶対値は最大'+worst.toExponential(2)+'でした。CSVには各試行の平均絶対SHAP値が大きい上位3列と値を収録しています。寄与の大きさから因果関係は判断できません。',
 small.join('、')+'では20行の下限に届かないため、回帰・SHAPの精度は掲載していません。',
 '## 二次元でも近い試料は近くに残るか',
 '18種類のうちXANESはFeとMnを分け、計19通りを調べました。表の数値は、同じ行で比較した近傍の一致率（%）です。例えば80%なら、元の空間で近い10試料のうち平均8試料が地図上でも近傍に残ります。',
 ['| データ | 比較行数 | PCA | UMAP 標準 / 変更 | t-SNE 標準 / 変更 | PCA 累積寄与率 |','|---|---:|---:|---:|---:|---:|',...maps].join('\n'),
 '各手法の通常の上限でも座標を確認したうえで、比較には同じ最大1,000行を使いました。シード値 42で抽出し、選択列を標準化しました。元の空間と二次元のユークリッド距離を使い、自分を除く近傍10件（少数データは行数から1を引いた値の3分の1を切り捨て、最大10件）の一致率を集計しました。同距離の境界は各点に等しく重みを割り当てます。重複が多いと数値が低くなる場合があります。',
 'UMAPの近傍数とt-SNEのPerplexityは標準15、変更後30（95行未満は3）を指定しました。実際の上限はUMAPで行数−1、t-SNEで行数から1を引いた値の3分の1を切り捨てた値です。2条件が同一になる場合もあります。CSVのparameter列が実際の値です。',
 'PCAの累積寄与率は2軸で説明できる分散の割合です。近傍の一致率とは異なります。もともと説明変数が2列ならPCAは二次元への回転に相当します。論文の頻出語など同じ入力が多い場合、地図上の細かな距離の解釈は控えてください。',
 '## 対象データと制約',
 'その時点の[収録データと出典](/about#datasets)を用いた固定集計です。3か月ごとに更新する論文などは最新の画面と件数や値が異なる場合があります。MagNetは全45ファイルから10万件を抽出してから各手法の上限を適用しています。欠測は選択列単位で除外し、抽出後に一定となる列は標準化の対象から外します。',
 '試行別CSVのn_source_tableは解析用の表の行数、n_validは有効行数、n_usedはその試行の使用行数です。入力ファイルのSHA-256を記録しています。標準条件と変更条件の比較は探索的なものです。実際の研究に使うときは、別の試料や論文で確かめてください。 [計算方法](/about#ml)'
]
writeFileSync('src/benchmark.md',citeReport(page.slice(0,4).join('\n')+'\n\n'+page.slice(4).join('\n\n')))
console.log(rows.length-1,total,forecasts,worst)
