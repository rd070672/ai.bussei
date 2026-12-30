# Data & AI | Bussei.jp

公開先 https://ai.bussei.jp/　GitHub は rd070672/ai.bussei、作業フォルダは ai-bussei です。

## 配布版の確認

`node scripts/check-releases.mjs` で配布元を照合します。2026-12-20 の確認対象は27件です。Figshare の公開DOI、Zenodo の DataCite 上の版、Materials Project の稼働版、MC2D のレコード、MagNet のリビジョン、UCI と NIMS SuperCon2 の入力ファイルの SHA-256 を確認します。確認不能は unknown、相違は review です。別のシリーズや論文の追加、入力データの完全性は個別に確認します。

Materials Project 2026.09.28 は `scripts/mp_release.py` 冒頭の AWS Open Data から必要な列を取得します。pyarrow を導入し、`python scripts/mp_release.py summary.parquet gga.parquet mixed.parquet r2scan.parquet` を実行します。summary は物性表に使います。再取得時は builder_meta.license と builder_meta.batch_id を含めます。BY-C のみを対象に GNoME のバッチを除きます。[公式の公開区分](https://docs.materialsproject.org/materials-project-data-lakehouse/access-controlled-data)と[再配布条件](https://materialsproject.org/about/terms)を確認し、公開前に謝辞の書き方を提供元に照会してください。競合相を除いた系では配布元の凸包との差は比較しないため、第6列は null です。凸包は thermo の GGA_GGA+U、GGA_GGA+U_R2SCAN、r2SCAN を別々に計算します。`node --test tests/workflow.test.mjs tests/mp-release.test.mjs` で配布元の energy_above_hull と機械学習の初期変数を確認します。

## 相平衡データの更新

- /phase は ORCHID の二元系ごとの熱力学評価を重ね、横軸を選択順に統一します。実測CSVを重ねても元の評価には混ぜません。
- /stability は JARVIS-DFT 3D v11（Figshare file 64391379）の ZIP を `python scripts/hull_data.py jdft_3d-9-24-2025.json.zip` で抽出します。Materials Project 2018年版（Figshare file 13309253）は同じスクリプトに mp_nostruct の圧縮JSONを指定します。
- /equilibrium は pycalphad 0.11.2 で計算します。Al–Fe、Au–Sn、Pb–Sn は 0.12.1 の tests/databases、従来3系は 0.11.2 の同フォルダを使用しました。6ファイルとも改行コードを除き両版で同一です。下記は ai-bussei で実行します。TDB は同梱せず、各計算ファイルにデータベース名、SHA-256、評価の書誌情報と条件を含めます。

```powershell
python scripts/equilibrium_grid.py alfe.tdb Al Fe 300 1900 25 src/public/thermo/eq-Al-Fe.json --source "I. Ansara, A. T. Dinsdale, M. H. Rand (eds.), COST 507 vol. 2 (1998), NIMS TDB (2007)"
python scripts/equilibrium_grid.py AuSn-13Don.tdb Au Sn 300 1400 25 src/public/thermo/eq-Au-Sn.json --source "H. Q. Dong et al., CALPHAD 42, 38-50 (2013), B. Hallstedt (2020)"
python scripts/equilibrium_grid.py pbsn.tdb Pb Sn 300 650 5 src/public/thermo/eq-Pb-Sn.json --source "T. L. Ngai, Y. A. Chang, CALPHAD 5, 267-276 (1981), NIMS TDB (2011)"
python scripts/equilibrium_grid.py alzn_mey.tdb Al Zn 300 1000 25 src/public/thermo/eq-Al-Zn.json --source "S. an Mey (1993), Z. Metallkd. 84, 451-455"
python scripts/equilibrium_grid.py Al-Mg_Zhong.tdb Al Mg 300 1000 25 src/public/thermo/eq-Al-Mg.json --source "Y. Zhong, M. Yang, Z.-K. Liu (2005), CALPHAD 29, 303-311"
python scripts/equilibrium_grid.py cumg.tdb Cu Mg 300 1400 25 src/public/thermo/eq-Cu-Mg.json --source "P. Liang et al. (1998), CALPHAD 22, 527-544"
```

## 層状材料の探索

/layered で JARVIS-DFT と MC2D を出典別に検索します。scripts/layered.py と scripts/mc2d.py で更新します。異なる出典間で同じ組成の構造を統合しません。

/delafossite と /max-phase は K. Choudhary, JARVIS-DFT 3D v11 (10.6084/m9.figshare.6815699.v11, CC BY 4.0) のバルク結晶から抽出した計算データです。NumPy を導入して `python scripts/structure_families.py` を実行すると、配布 ZIP を取得・検証し、2つの JSON を再生成します。引数に取得済みの jdft_3d-9-24-2025.json.zip も指定できます。収録条件は各ページに記載しています。

/mxene, /tmd, /ruddlesden-popper は NumPy と openpyxl を導入して `python scripts/layered_families.py` で更新します。引数でキャッシュフォルダを指定する場合、mxgap_database.xlsx（D. Ontiveros et al., 10.5281/zenodo.14858916）、d2-12-12-2022.json.zip と jdft_3d-9-24-2025.json.zip（K. Choudhary, JARVIS-DFT 2D v8 / 3D v11）を置きます。各データは CC BY 4.0。出典や加工方法、各構造の原資料の行番号または JARVIS ID は各ページと CSV に記載しています。

## 解析とモデル比較の管理

- [材料記述子](https://ai.bussei.jp/descriptors) は formula 列に原子数比の組成式を入れます。基本7列または統合151列から選んだ特徴量を既存の機械学習画面に渡せます。半径・電気陰性度は matminer の Magpie 表を使い、利用条件は `src/public/magpie-license.txt` に収録しています。
- [逆設計](https://ai.bussei.jp/inverse) は `data/steel.json` の実測値と組成補間による推定値を区別します。自分のCSVでは試料名と2物性を指定し、パレート最適な候補を調べます。
- [機械学習ポテンシャル](https://ai.bussei.jp/mlip) と [結晶構造生成AI](https://ai.bussei.jp/generation) は公開ベンチマークの再集計です。再取得するときだけルートで `python scripts/compare-models.py` を実行します。Matbench Discovery の固定コミットと LeMat-GenBench 公開表（All、詳細、件数表示）から `.vitepress/theme/comparisons.json` を作ります。出典の版を変える場合は評価母集団、単位、欠損値、抽出条件、本文中の例も照合してください。

解説は各URLと同名の `src/*.md`、計算と画面は `.vitepress/theme/`、トップの項目は `.vitepress/theme/directory.mjs` にあります。数値の確認には `node --test tests/material-analysis.test.mjs` を使います。通常の更新時には外部ベンチマークを取得しません。

## 日常の更新

Node.js 24 を用意し、初回は npm.cmd ci を実行します。PowerShell でこのフォルダを開きます。

| コマンド | 内容 |
| --- | --- |
| `npm.cmd run docs:dev` | データを生成し、ローカルでプレビュー |
| `.\up --check` | 変更一覧だけを表示 |
| `.\test` | AI の単体テストだけを実行。送信なし |
| `.\up --build` | データを生成し本番ビルドを実行。テスト・送信なし |
| `.\up` | 変更をコミットして main に送信。テストとビルドは GitHub Actions で実行 |
| `..\up-all --check` と `..\up-all` | 親の GitHub フォルダに置いたコマンドで5サイトを確認・更新 |

表紙と一覧は src/index.md、背景は src/public/images/top21.png、出典は src/about.md、収録データは data/ です。共通メニューの原本は bussei/portal/.vitepress/theme/Bussei.vue です。

## データを入れ替える

通常のビルドでは収録済みのファイルを使います。手元で再取得する場合は Python 3.12 で以下を実行します。論文だけを更新する場合は最後の Python コマンドだけで構いません。

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r scripts/requirements.txt
.\.venv\Scripts\python scripts/collect.py --check
.\.venv\Scripts\python scripts/experiments.py --check
.\.venv\Scripts\python scripts/properties.py --check
.\.venv\Scripts\python scripts/papers.py
.\up --build
```

- collect.py は無機結晶の弾性特性、experiments.py は二元系状態図、三元非晶質合金、圧粉磁心、薄帯の固定版を照合します。保存する場合のみ --check を外します。原典のハッシュが変化したら、配布条件、版、列と単位を確認してから対応します。
- [arXiv 論文マップ](https://ai.bussei.jp/papers) は3・6・9・12月の19日 11:42 JSTにGitHub Actionsで更新します。手動で更新する場合は Actions → Deploy VitePress site to Pages → Run workflow の再取得を有効にします。
- ローカルで再計算する場合は Python 3.12 で `python -m pip install -r scripts/requirements.txt`、`python scripts/papers.py` の順に実行します。`scripts/arxiv_window.py` がUTCで前日0時を終端（含まない）とし、6か月分を1区間ずつ4秒以上の間隔で取得します。初回投稿が対象です。区間ごとにAPI件数、各ID、日付を照合します。取得失敗時には既存ファイルを残します。抄録は公開データに含めません。
- 分類別の分布は `/papers?view=heat`、将来性は `?view=outlook`、知識グラフは `?view=graph`、未開拓領域は `?view=gaps` で開けます。辞書・集計は `.vitepress/theme/topics.mjs`、画面は `Papers.vue` と `TopicPanel.vue` です。分類や語句を変更した場合は `node --test tests/topics.test.mjs tests/research.test.mjs` で確認します。
- 更新ごとに直近6か月の地図を作り直し、前の地図は data/paper-archive/ に日付別に圧縮保存します。3か月ずつ重なるため、半年ごとの比較にはタブを1つおきに選びます。2回目の公開から /papers に期間選択が現れます。取得・テスト・ビルド成功後に対象データのみを main に通常pushします。作業前に `git pull --ff-only` で最新の保存版を取り込んでください。通常のpushでは論文を再取得しません。
- properties.py はホイスラー合金、鋼、熱電材料、誘電体の Figshare 固定版を照合します。再生成には --check を外します。データ更新時は出典・件数・欠測と単位を確認し、.vitepress/theme/properties.mjs の比較項目と tests/properties.test.mjs を併せて見直します。
- 解析・加工の方法は [データの出典](https://ai.bussei.jp/about#datasets) にあります。ORCHID、HEFMAG、Fe/MgO、UCSB の CC BY 4.0 データは引用情報を保持します。Figshare の MIT 配布版には [許諾表示](src/public/matminer-license.txt) を添えています。原著、転載図、データの権利はそれぞれの権利者に帰属します。

## 追加した8ページを管理する

画面の入口は `src/index.md`、各ページは `src/ページ名.md`、出典と条件は `src/about.md` です。CSVの引用情報は `.vitepress/theme/research.mjs` にあります。

| ページ | 操作と比較の例 | 生成元 |
| --- | --- | --- |
| /core | 波形のある行に絞り、比較用に曲線を固定して別の測定を選択 | MagNet、loops.py と core.py |
| /magnets | 希土類なしで絞り、異方性、相安定性、UMAPを順に確認 | NovoMag、atlas.py magnets |
| /xanes | 18元素のK端・L₃端から選択。実測値と2列CSVの比較、一次微分、線形結合、残差、PCA | Fe・Mn は atlas.py xanes、追加16元素は scripts/xanes.py と data/xanes-sources.json |
| /glassmd | 冷却条件と焼鈍温度を固定し、配置1と200の動径分布関数を比較 | ZrCu、structures.py と atlas.py glassmd |
| /coatings | 被覆材を選択し、周波数や磁束密度を動かして鉄損を比較 | 図表データ、atlas.py coatings |
| /process | 特性・単位を選択し、試料状態から原論文へ移動 | 鋼、atlas.py process |
| /transport | 実測の磁場掃引、2キャリア計算、角度解析、楕円体モデルを切替 | EuIn₂As₂、atlas.py transport と transport.mjs |
| /trends | 年別推移、直近の特徴語、分野間の共起を表示 | history.py と論文マップ |

日常の更新には下記の再計算は不要です。配信用の `data/lab/*.json.gz` をビルド時に展開し、大きなデータは選択条件ごとに読み込みます。元の測定データとPython環境はリポジトリ外に置きます。再生成時はPython 3.12の仮想環境で次のコマンドを順に実行し、途中で失敗した場合は後続処理を止めてください。

```powershell
$cache = Join-Path $env:LOCALAPPDATA BusseiAtlas
python -m pip install numpy==2.2.6 scipy==1.15.3 scikit-learn==1.7.2 pyarrow==20.0.0 umap-learn==0.5.9.post2 numba==0.61.2 openpyxl
python scripts/fetch_atlas.py $cache
python scripts/loops.py $cache
python scripts/core.py $cache
python scripts/structures.py $cache
python scripts/atlas.py $cache magnets xanes glassmd coatings process transport
python scripts/xanes.py $cache --fetch
python scripts/history.py $cache
.\test
.\up --build
```

fetch_atlas.py は6ファイルのSHA-256を照合します。loops.py と structures.py は配布ファイルの一部だけを取得します。atlas.py は末尾に対象名を1つだけ指定して再計算できます。学習結果はライブラリや実行環境により変動する場合があります。

arXivの年別統計は2016〜2025年の固定集計で、取得済みの応答を再利用します。再照会には別の空のキャッシュを指定します。対象年を繰り上げるときは history.py、tests/atlas.test.mjs と出典の期間を合わせます。最近の特徴語と共起図は四半期ごと更新の論文マップに連動します。テストとビルドに成功したら差分を確認して `.\up` で公開します。

## 機械学習ページの更新

[材料データの機械学習](https://ai.bussei.jp/ml) は src/ml.md と .vitepress/theme/ML.vue から開きます。CSVは端末内にだけ読み込み、ページ間の受け渡しは MlLink.vue と ml-share.mjs で行います。再読み込みすると消えます。計算方法は src/about.md の「材料データの機械学習」に記載しています。

- 収録データの追加と列の設定は ml-data.mjs の catalog、settings、preset を更新します。予測前に利用できる情報だけを推奨説明変数にし、同じ組成や論文が学習・評価に分かれないようグループ列を設定します。
- Web Worker の入口は ml.worker.mjs、回帰とSHAPは ml-forest.mjs、低次元化は ml-math.mjs、図と出力は MLResult.vue です。手法の行数上限は ML.vue と ml-math.mjs の両方を確認します。
- 依存関係を追加したため初回は npm.cmd ci を実行します。ライブラリを更新するときは src/public/ml-licenses.txt も確認します。検証は .\test と .\up --build、公開は .\up です。

## 機械学習の比較を再実行する

通常の更新処理とは別に検証ページとCSVを作成します。初回は npm.cmd ci、日本語版のページは src/benchmark.md、試行ごとの結果は src/public/ml-trials.csv です。次の順で実行し、各段階の成功を確認してください。

```powershell
node .vitepress/digest.mjs
$run = Join-Path $env:TEMP ("Bussei-trials-" + [guid]::NewGuid())
node scripts/trial.mjs $run maps
node scripts/trial.mjs $run rf
node scripts/trial-extra.mjs $run
node scripts/trial-report.mjs $run (Get-Date -Format yyyy-MM-dd)
.\test
.\up --build
```

中断した同一実験に限り同じ $run を再利用できます。データやモデルを変更したら新規フォルダで実行してください。対象は作業ツリーに収録されたデータです。四半期ごとで公開される論文は収録版と異なることがあります。実験の条件は scripts/trial*.mjs と .vitepress/theme/ml-variants.mjs にあります。集計結果を読み、件数・測定単位・比較条件を確認してから公開してください。

## 4つの機械学習実験を更新する

`/ml` から `/pilot` を開きます。表示用の集計は `.vitepress/theme/pilot-results.json` に保存します。通常のビルド、`.\up`、`.\up-all` では再学習しません。元データの変更に合わせて、次の順で明示的に再計算してください。Python 3.12、NumPy 2.2.6、SciPy 1.15.3、scikit-learn 1.7.2 で検証しています。

```powershell
node .vitepress/digest.mjs
node scripts/pilot/prepare.mjs
python scripts/pilot/compare.py
python scripts/pilot/maps.py
python scripts/pilot/bayes.py
python scripts/pilot/pack.py
node scripts/pilot/offline.mjs ./dist/Bussei-AI-lab.html
npm run docs:build
```

各コマンドが正常終了したことを確認してから次に進みます。一時ファイルは `.vitepress/.temp/pilot` にあるため、途中でビルドを挟まないでください。単体HTMLが不要なら offline.mjs を省略できます。出力先は任意です。

- 自動比較では同じグループを学習と評価にまたがせず、学習側の3分割交差検証の平均絶対誤差で選びます。最終評価は1回の固定分割です。
- 非晶質形成の検証は合金系ごとに5分割します。組成図は全件で再学習した推定で、検証スコアとは分けて読みます。
- Isomap は近傍グラフが分断した場合に描画を止めます。Fe・Mn K端の測定スペクトルで近傍5点の一致率を確認します。
- 旧集計のベイズ最適化は既存候補からの逐次選択を100回模擬します。公開画面の探索は下記のとおりブラウザで再計算します。未測定材料での実験結果ではありません。

## データベースと機械学習の導線

- トップの一覧・分野名・検索用の別名は `.vitepress/theme/directory.mjs` の `sections` で管理します。各項目の先頭は詳細ページのパスと `ml-data.mjs` のデータ名に合わせます。弾性特性は `/elastic` に移し、旧リンク `/#database` も維持しています。
- データを絞り込んだら「選択データで機械学習」で選択中の表を渡せます。受け渡しはブラウザのメモリ内で一度だけ行います。再読み込み前に必要な表をCSVで保存してください。
- `/ml` はその場で計算する画面、`/pilot` はモデル比較・非晶質形成予測と逐次探索の解析例、`/benchmark` は手法の検証結果です。解析例は `?view=compare`、`?view=glass`、`?view=bayes`、`?view=pareto` で直接開けます。

## ページを追加する

1. 公開許諾、引用情報、単位、欠損処理、版と取得日を記録します。私有データ・APIキーをリポジトリや公開ファイルに置かないでください。公開できないデータは利用条件の範囲内で /local から端末上で処理します。
2. src/phase.md などを参考にページを作り、.vitepress/theme/ に Vue コンポーネントを追加します。.vitepress/theme/research.mjs に出典と計算関数を追加し、tests/ で検証します。新しい収録ファイルを追加する場合は up.cmd の対象も明示します。
3. .vitepress/digest.mjs に配布データとポータルの掲載候補を登録します。src/public/data/ と digest.json は自動生成です。src/index.md の入口、src/about.md の方法と利用条件を更新します。
4. 実測と推定を区別し、同じ絞り込みで図の点数とCSV行数を照合します。公開後は /revision.txt と /digest.json、各ページのグラフ、CSVと出典を確認します。

## 実測XAFSとベイズ最適化

- `/ml?data=xafs` ではTi・S・Feを選んでから「選んだ元素で次元削減」を押します。元データの再取得は `python scripts/xafs.py` で実行します。版を変更するときはMD5と利用条件、補間範囲、出典も更新します。
- `/pilot?view=bayes` と `/pilot?view=pareto` は同一初期点のEI・EHVIと無作為抽出を比較します。目的方向、初期点数、上限、相関長、シード値を変え、スライダーで各段階の予測分布を確認できます。
- モデル比較用の元データを差し替えたときは `node .vitepress/digest.mjs`、`node scripts/search-pools.mjs`、`node --test tests/optimization.test.mjs` の順に実行します。候補は既定の入出力がそろう行から固定抽出した最大320行で、論文マップの定期更新とは独立に維持します。候補を更新したら data/lab/optimization.json.gz をコミットしてください。通常の公開ビルドでは再抽出しません。

## 超伝導転移温度のデータ更新

[超伝導体の転移温度](https://ai.bussei.jp/supercon) では UCI、Lee らの SuperCon 整理版、NIMS SuperCon2 を比較します。各配布物は CC BY 4.0 で、出典・加工方法はページ末尾と scripts/supercon.py にあります。標準集計では NIMS のうち実験値を原論文で確認した記録のみ採用し、200 K以上の未確認値と理論予測は集計しません。原資料はハッシュで固定し、訂正は scripts/supercon-reviews.json に資料名、行ID、組成、原値、DOI、確認日、根拠とともに記録します。元の行に変化があると再生成を停止します。初期の学習対象は確認済みの実験値に限定します。探索用の superconMatched は UCI・Lee の両方で同一原子比の転移温度が一つに一致する組成です。

通常の公開時は計算済みの data/lab/supercon*.json.gz を展開します。集計を更新する場合のみ、リポジトリ直下で Python 3.12 の独立環境を使って次を実行します。

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install matminer==0.10.1 pymatgen==2026.10.24 pymatgen-core==2026.12.15 numpy==2.5.5 scipy==1.18.1
.\.venv\Scripts\python.exe scripts/supercon.py .cache/supercon
node .vitepress/digest.mjs
node --test tests/supercon.test.mjs
```

取得ファイルの SHA-256 が一致しない場合は自動更新を停止します。配布版を変更する際は利用条件・列・単位・組成数を確認し、出典、検査用のハッシュと件数を更新してください。特徴量定義を変更した際はキャッシュの保存先を変えて再計算してください。

### 超伝導体の材料系別表示

材料系は `scripts/supercon_stats.py` の system 関数で組成ごとに一つ決め、全データと材料系ごとに相関を計算します。分類を修正したら上記のコマンドでデータを再生成します。名称とライト・ダークの色は `.vitepress/theme/supercon.mjs` の systems、凡例と分類条件は Supercon.vue にあります。分類は組成に基づく目安です。


## 物性別の相関と候補探索

[物性別の相関と候補探索](https://ai.bussei.jp/properties) で10物性を切り替えます。材料系、元素、構造、出典の順に絞り込み、相関ランキングの名前で横軸を変更します。チェックした列は機械学習とCSVに引き継ぎます。未選択時は Magpie の組成加重平均22列を使います。

- 出典と定義は `.vitepress/theme/property-meta.mjs` にあります。原データはリポジトリ外に保存します。再配布条件を確認してから、取得先と SHA-256 を `scripts/property-files.json` に追記します。
- Python 3.12、matminer 0.10.1 とその依存ライブラリ、spglib、openpyxl を使います。下記はリポジトリ直下から実行します。原典を変更したときは毎回空の作業ディレクトリを指定し、MP の構造中間ファイルも再計算します。
- 構造・磁気状態・測定条件が異なるものは別の観測です。同じ原子比の比較は探索用です。原子配置の等価性まで同定したことにはなりません。温度の自動抽出候補は原論文と照合してください。
- 全件の分布と相関を計算します。機械学習は500万入力セルが上限です。標準設定で3回帰モデルと PCA は現在の各物性の全対象行を扱えます。RF・UMAP は最大5000行、t-SNE は1000行、Isomap は350行です。
- シード値42、組成ごとに分割した評価の再現コマンドは `node scripts/property-trial.mjs` です。出力を確認し、更新時には UTF-8 の `src/public/property-trial.tsv` と解説を合わせます。通常の公開時に学習は再実行しません。

```powershell
python scripts/property_catalog.py ../property-cache
node scripts/property-trial.mjs
node --test tests/*.test.mjs
npm run docs:build
```

## 磁歪・磁気弾性の文献データと予測

再配布の判定は data/magnetostriction-rights.json に出典ごとに記録します。2026-12-21 に arXiv の各版のライセンス表示と Crossref の出版社登録情報を照合しました。商用利用・改変制限、他文献からの再掲や判定保留のデータは掲載しません。calculations は当該著者の計算値だけを対象にします。新しい原典を登録したら掲載箇所の権利表示と第三者への帰属を確認し、公開範囲を更新してください。

公開版の再生成には node .vitepress/digest.mjs を使います。画面と機械学習には magnetostriction-public.mjs を使い、原資料をブラウザに配信しません。磁歪・XAFS の保存処理は SourceZip.vue と source-archive.mjs で CSV と日英の SOURCES.txt を一括保存できます。手元の測定ファイルに公開資料のライセンスを付けないようにしてください。

- 出典 [1]〜[23] は magnetostriction-data.mjs と magnetostriction-extra.mjs、[24] 以降は .vitepress/theme/magnetostriction-fulltext.json に収録しています。出典番号は配列の順です。DOI、全文 URL、原表・節の位置、試料、組成、物性の定義と単位を記録します。未収録は null またはキーなしです。
- 2026-12-20 に Europe PMC で OPEN_ACCESS:Y AND HAS_FT:Y を指定し、以下の検索の和集合を PMCID で重複除去しました。候補は src/public/magnetostriction-screening.csv にあります。source_number が空欄なら今回の採用なしです。PMC Open Access の JATS XML 本文と表を検索し、組成・定義・数値を照合できた行を転記しました。全件を人手で精読した結果ではありません。
  - (TITLE_ABS:magnetostriction OR TITLE_ABS:magnetostrictive OR TITLE_ABS:magnetoelastic) AND (BODY:"ppm" OR BODY:"magnetostriction constant" OR BODY:"magnetoelastic constants")
  - (TITLE_ABS:magnetostriction OR TITLE_ABS:magnetoelastic) AND (BODY:"elastic constants" OR BODY:"magnetoelastic coupling constants" OR BODY:"magnetostriction constants")
  - (TITLE_ABS:"Heusler" OR TITLE_ABS:"ferrites" OR TITLE_ABS:"Fe-Ga") AND BODY:"elastic constants" AND (BODY:"C11" OR BODY:"C44")
  - (BODY:"saturation magnetostriction" OR BODY:"magnetostriction coefficient") AND BODY:"saturation magnetization" AND (BODY:"ppm" OR BODY:"magnetoelastic")
- [54] は別途照合した MAELAS 2.0 Table 3 の mode 2 列です。非立方晶は原表の記号を使います。立方晶の予測から多結晶 λs、縦磁歪、平行・垂直の差、B₁₁、仮定した弾性定数を除外します。磁歪の定義が本文と図で食い違う場合は保留します。例として doi:10.1038/srep03521 の Fe–Ga–Cu は本文 λ001 と Fig. 2 の 3λ001/2 を区別する必要があります。
- /ml の標準データは公開対象の第一原理計算 λ₁₀₀ です。文献表では選択した物性の組成別中央値を転送できます。方向別の予測は λ₁₀₀ に有理二次カーネル、他にガウスを使用します。これは既存データでの探索的な選択です。組成別・文献別の検証は magnetostriction.mjs にあり、後者では他の出典の同一組成も除きます。
- 電子状態の CSV は「磁気弾性から間接予測」→「電子状態から推定」→「入力例 CSV」。同一条件で方向ごとに 1 組成 1 行とします。傾きは単位ひずみあたりで、100 は εzz に対する [001]−[100]、111 は 2εxy に対する [110]−[1−10]。参照 B は独立に評価した値を推奨します。空欄の行は予測対象になります。入力例は仮定値です。
- 追加後は `node --test tests/magnetostriction.test.mjs tests/directory.test.mjs` で数値・出典・分割を確認し、件数の期待値を原表に合わせて更新してください。

### データの追加と再検証

- 収録時は行ごとに試料、測定方法、測定温度、磁場、成膜温度、表・図番号を区別します。不明は null とし、図の概算は approx、横軸も概算なら compositionApprox を指定します。単結晶の (3/2)λ は換算前を raw に残します。二次資料に再掲された点は独立な実験として数えないでください。
- 「文献と学習の条件」で温度、試料、出典を選択します。参照資料ごとの交差検証では、評価資料と同じ組成を他の資料からも除きます。文献内・文献間の類似組成、温度不明、図の丸めによる誤差は残ります。係数の符号と単位に疑義がある場合は保留にします。
- 「磁気弾性から間接予測」にある DOS は、[NIMS DXMag](https://www.nims.go.jp/group/spintheory/database/electronic_dos/) の PDOS_json_full_cubic_241229 を使用。T. Tadano, [HeuslerDB_elecDOS](https://doi.org/10.48505/nims.5794)、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。各計算の UUID は CSV に保存されます。加工した値の定義は画面に記載しています。
- 加工済みファイルを通常のビルドで展開します。再生成時だけ Python 3.11 以上と NumPy 2 以上を用い、取得した元データをリポジトリ外に置いて `python scripts/magnetostriction_dos.py ../fullDOS.tar.xz data/lab/magnetostriction-dos.json.gz` を実行します。異なる版を使うときはハッシュ、列、構造型とテストの再確認が必要です。磁歪との照合は立方晶フルホイスラー内で原子比が一致し、候補が一意のものに限定しています。無ひずみの DOS を Bruno 残差の教師値には使いません。
- `/descriptors` では基本7指標のみ、または追加14列と Magpie の重複しない130列を含む統合版を選べます。CSV に目的物性を含めて選択すると、別の測定結果を説明変数に混ぜずに `/ml` へ移動できます。定義は `src/descriptors.md` と `.vitepress/theme/alloy-features.mjs` にあります。

### 既存資料の横断利用

`python scripts/extend_properties.py CACHE --tools ../tools-bussei` は、層状材料の JSON の生成後に実行します。CACHE に d2-12-12-2022.json.zip と jdft_3d-9-24-2025.json.zip を用意してください。--tools を省略すると AI の追加分だけ更新できます。

- data/property-additions.json.gz は単層・MXgap・MC2D の値と JARVIS-DFT 3D v11 の追加分です。K. Choudhary、D. Campi ほか、D. Ontiveros ほかの CC BY 4.0 の各資料を利用します。追加分は .vitepress/digest.mjs で画面用の gap / moment にのみ統合し、回帰ベンチマークの固定入力は保持します。
- Tools には層状材料4群に対応した423個の計算セルの格子と全原子の分率座標を出力します。各ページと構造ファイルに出典を表示します。
- La 系の構造量と MC2D の追加記録はそれぞれ scripts/layered_families.py と scripts/mc2d.py の生成物です。単層のギャップ列は scripts/layered.py で再生成します。
