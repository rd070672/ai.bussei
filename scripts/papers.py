"""arXiv API, TF-IDF / SVD / t-SNE. 抄録は解析時だけ使用する。"""
import json
import re
import sys
import time
from pathlib import Path
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET
import numpy as np
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.manifold import TSNE
from sklearn.preprocessing import normalize
from threadpoolctl import threadpool_limits

ROOT = Path(__file__).resolve().parents[1]
ENDPOINT = "https://export.arxiv.org/api/query?search_query=cat%3Acond-mat.%2A&start={}&max_results=1000&sortBy=submittedDate&sortOrder=descending"


def collect():
    records = {}
    corpus = []
    for start in range(0,5000,1000):
        if "--offline" in sys.argv:
            xml=(Path(sys.argv[sys.argv.index("--offline")+1])/("arxiv-api"+str(start or "")+".xml")).read_bytes()
        else:
            if start:
                time.sleep(5)
            req=Request(ENDPOINT.format(start),headers={"User-Agent":"Bussei.jp research dashboard (https://bussei.jp/contact)"})
            with urlopen(req,timeout=120) as response:
                xml=response.read()
        entries=ET.fromstring(xml).findall("{*}entry")
        if len(entries)!=1000:
            raise ValueError("arXiv API: incomplete page")
        for entry in entries:
            identifier = entry.findtext("{*}id").split("/")[-1]
            key=identifier.split("v")[0]
            if key in records:
                continue
            if not re.fullmatch(r"\d{4}\.\d{4,5}v\d+",identifier):
                raise ValueError(identifier)
            title=" ".join(entry.findtext("{*}title").split())
            date=entry.findtext("{*}published")[:10]
            category=entry.find("{*}primary_category").attrib["term"]
            tags=[node.attrib["term"] for node in entry.findall("{*}category")]
            if not any(c.startswith("cond-mat.") for c in tags):
                raise ValueError("unexpected category")
            records[key]=dict(id=identifier,date=date,title=title,category=category,tags=tags)
            corpus.append(title+" "+title+" "+entry.findtext("{*}summary"))
        print("arXiv",start+1000,flush=True)
    if len(records)<4700: raise ValueError("too many duplicates")
    ordered=sorted(zip(records.values(),corpus),key=lambda item:item[0]["date"],reverse=True)
    return [x[0] for x in ordered],[x[1] for x in ordered]


def main():
    rows,docs=collect()
    tf=TfidfVectorizer(stop_words="english",min_df=5,max_df=.4,max_features=14000,sublinear_tf=True,token_pattern=r"(?u)\b[a-zA-Z][a-zA-Z0-9-]{2,}\b")
    x=tf.fit_transform(docs)
    vocab=tf.get_feature_names_out()
    with threadpool_limits(limits=2):
        latent=normalize(TruncatedSVD(n_components=64,random_state=13).fit_transform(x))
        xy=TSNE(n_components=2,perplexity=35,random_state=13,max_iter=800,init="pca",n_jobs=2).fit_transform(latent)
    if not np.isfinite(xy).all(): raise ValueError("invalid embedding")
    for i,row in enumerate(rows):
        row["x"],row["y"]=[round(float(v),4) for v in xy[i]]
        row["words"]=vocab[x[i].indices[np.argsort(-x[i].data)[:5]]].tolist()
    for start in range(0,len(rows),150):
        similarities=(x[start:start+150]@x.T).toarray()
        for pos,sim in enumerate(similarities):
            sim[start+pos]=-1
            rows[start+pos]["related"]=[[rows[j]["id"],round(float(sim[j]),4)] for j in np.argsort(-sim)[:5]]
    file=ROOT/"data"/"papers.json"
    file.with_suffix(".tmp").write_text(json.dumps(rows,ensure_ascii=False,separators=(",",":")),encoding="utf8")
    file.with_suffix(".tmp").replace(file)
    print(len(rows),rows[-1]["date"],rows[0]["date"])


if __name__=="__main__":
    main()
