// User data stays in a JSON string, never in executable notebook source.
export function notebook(input,reference,engine){
 const cells=[]
 function cell(type,source){
  cells.push({id:'bussei-'+cells.length,cell_type:type,metadata:{},...(type==='code'?{execution_count:null,outputs:[]}:{}),source:source.split(/(?<=\n)/)})
 }
 const note=text=>cell('markdown',text),code=text=>cell('code',text)
 note('# Bussei Data & AI · '+input.method+'\n\n解析に使用した数値、グループ、列名、条件と結果を収録しています。非公開データを含む場合は外部にアップロードせず、ローカルで実行してください。\n\nRun the cells in order. The saved data include the selected inputs and group labels. Keep private files local.')
 const data=JSON.stringify(JSON.stringify({input,reference})).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')
 code('import json, numpy as np\npayload = json.loads('+data+')\nconfig = payload["input"]\nX = np.asarray(config["X"], dtype=float)\nref = np.asarray(payload["reference"]["xy"])\nprint(X.shape, config["columns"])\nprint({k:v for k,v in config.items() if k not in ["X","y","groups","rowIds","columns"]})')
 if(input.method==='pca'){
  note('## PCA · NumPy\n\nブラウザで使用した行と変数を標準化して再計算します。主成分の符号は任意なので、比較時に向きを揃えます。')
  code('r = payload["reference"]\nA = X[r["ids"]][:, r["keep"]]\nZ = (A-A.mean(axis=0))/A.std(axis=0,ddof=1)\n_, s, V = np.linalg.svd(Z, full_matrices=False)\nscore = Z @ V[:2].T\nscore *= np.where((score*ref).sum(axis=0)<0, -1, 1)\nprint("Explained variance ratios", (s*s/(s@s))[:2])\nprint("Maximum coordinate difference",np.max(np.abs(score-ref)))')
 }else if(reference.pred){
  note('## Test data · NumPy\n\nブラウザと同じ検証行で誤差を求めます。下のセルでモデルを再学習できます。')
  code('y, pred = ref.T\nprint("Test rows", len(y))\nprint("RMSE", np.sqrt(np.mean((y-pred)**2)))\nprint("MAE", np.mean(abs(y-pred)))')
 }
 note('## Reproduce the browser calculation\n\n丸め方、分割、乱数を合わせるため、Python から同梱の計算コードを Node.js で実行します。Node.js 18 以上が必要です。外部からデータを取得する処理はありません。')
 code('import subprocess, shutil, tempfile, pathlib\nnode = shutil.which("node")\nif not node: raise RuntimeError("Install Node.js 18+ to rerun the browser algorithm")\nengine = '+JSON.stringify(engine)+'\nwith tempfile.TemporaryDirectory() as directory:\n    f = pathlib.Path(directory) / "run.cjs"\n    f.write_text(engine, encoding="utf8")\n    result = json.loads(subprocess.run([node,str(f)],input=json.dumps(config),text=True,capture_output=True,check=True).stdout)\nxy = np.array(result["xy"])\nprint("Same row order",result["ids"] == payload["reference"]["ids"])\nprint("Matches browser", np.allclose(xy,ref,rtol=1e-6,atol=1e-7))')
 code('import matplotlib.pyplot as plt\nplt.scatter(xy[:,0],xy[:,1],s=10,alpha=.65)\nplt.xlabel("Measured" if "pred" in result else "Component 1")\nplt.ylabel("Predicted" if "pred" in result else "Component 2")\nplt.title(config["method"])\nplt.show()')
 return {nbformat:4,nbformat_minor:5,metadata:{kernelspec:{name:'python3',display_name:'Python 3',language:'python'}},cells}
}
