"""arXiv API, TF-IDF / SVD / t-SNE. 抄録は解析時だけ使用する。"""
import json
import gzip
import sys
from pathlib import Path
import numpy as np
from arxiv_window import collect
from sklearn.cluster import KMeans
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.manifold import TSNE
from sklearn.preprocessing import normalize
from threadpoolctl import threadpool_limits

ROOT = Path(__file__).resolve().parents[1]
def main():
    cache=Path(sys.argv[sys.argv.index('--cache')+1]) if '--cache' in sys.argv else None
    rows,docs=collect(cache)
    print('Collected',len(rows),flush=True)
    tf=TfidfVectorizer(stop_words="english",min_df=5,max_df=.4,max_features=14000,sublinear_tf=True,token_pattern=r"(?u)\b[a-zA-Z][a-zA-Z0-9-]{2,}\b")
    x=tf.fit_transform(docs)
    vocab=tf.get_feature_names_out()
    with threadpool_limits(limits=2):
        coords=TruncatedSVD(n_components=64,random_state=13).fit_transform(x)
        latent=normalize(coords)
        groups=KMeans(n_clusters=16,n_init=6,random_state=13).fit_predict(latent)
        print('SVD and clustering complete',flush=True)
        xy=TSNE(n_components=2,perplexity=35,random_state=13,max_iter=800,init="pca",n_jobs=2).fit_transform(latent)
    if not np.isfinite(xy).all(): raise ValueError("invalid embedding")
    for i,row in enumerate(rows):
        row["x"],row["y"]=[round(float(v),4) for v in xy[i]]
        row["svd"]=[round(float(z),6) for z in coords[i,1:3]]
        row["cluster"]=int(groups[i])
        row["words"]=vocab[x[i].indices[np.argsort(-x[i].data)[:5]]].tolist()
    print('t-SNE complete',flush=True)
    for start in range(0,len(rows),150):
        similarities=(x[start:start+150]@x.T).toarray()
        for pos,sim in enumerate(similarities):
            sim[start+pos]=-1
            rows[start+pos]["related"]=[[rows[j]["id"],round(float(sim[j]),4)] for j in sorted(np.argpartition(-sim,5)[:5],key=lambda j:-sim[j])]
    file=ROOT/"data"/"papers.json"
    archive=file.parent/'paper-archive'
    archive.mkdir(exist_ok=True)
    if file.exists():
        previous=file.read_bytes()
        old=json.loads(previous)
        if old[0]['until']>=rows[0]['until']:
            raise ValueError('新しい期間ではないため既存の論文マップを保持します')
        target=archive/(old[-1]['window']+'_'+old[0]['until']+'.json.gz')
        if target.exists() and gzip.decompress(target.read_bytes())!=previous:
            raise ValueError('既存の保存版は上書きしません')
        if not target.exists():
            with target.open('xb') as out:
                out.write(gzip.compress(previous,mtime=0))
    file.with_suffix(".tmp").write_text(json.dumps(rows,ensure_ascii=False,separators=(",",":")),encoding="utf8")
    file.with_suffix(".tmp").replace(file)
    print(len(rows),rows[-1]["date"],rows[0]["date"])


if __name__=="__main__":
    main()
