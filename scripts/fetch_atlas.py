"""Retrieve pinned public source files into an external cache. No automatic data updates."""
import hashlib
from pathlib import Path
import shutil
import sys
from tempfile import TemporaryDirectory
from urllib.request import Request, urlopen

def zenodo(record, name):
    return f'https://zenodo.org/records/{record}/files/{name}?download=1'

sources = {
    'magnet.parquet': ('https://huggingface.co/datasets/minjiechen/MagNet/resolve/b07e355860adaa8ed7ac91c39a5179817836e9e9/releases/magnet-steady-state-training-ready/data/scalar/full/part-00000.parquet',
                       '549d7d5010f86596327b209aebb6c33501384a4e40f69aac6ed11350e446a839'),
    'magdb.json': (zenodo(17399362,'magdb.json'),
                   '125bb5f10608b59c825f6642deea4df81fe41020e58990bf098c33f3cc865e7d'),
    'STANDARDS_DAT.zip': (zenodo(22554443,'STANDARDS_DAT.zip'),
                          '7983121bcc50dd19a8179282a3176264875dd3909e7ef4ed956c779df4e3ceb1'),
    'oxide.xlsx': ('https://ndownloader.figshare.com/files/62293366',
                   'bdbb739785bf3a59140babc2b216cc8e47052261b55b9b70519e34a99f210c67'),
    'steel_pp_v1_data.zip': (zenodo(24231683,'steel_pp_v1_data.zip'),
                             'ee3abbac32cec4f2c2f975f65d2d318b7502c00c5ed508b6170a5d80755a19b8'),
    'eu.dat': (zenodo(19160605,'Eu_In_As_HE_act3_20221013.dat'),
               '52352d64d48de0e09c7757594a60250e29ff95c98e873151b07d74705f65c66c')
}

def verify(path, expected):
    with path.open('rb') as f:
        if hashlib.file_digest(f,'sha256').hexdigest() != expected:
            raise ValueError(f'Unexpected SHA-256 for {path.name}. Check the source version.')

cache = Path(sys.argv[1]).resolve()
cache.mkdir(parents=True, exist_ok=True)
for name,(url,sha) in sources.items():
    target = cache/name
    if target.exists():
        verify(target,sha)
    else:
        with TemporaryDirectory(dir=cache) as tmp:
            part = Path(tmp)/name
            with urlopen(Request(url,headers={'User-Agent':'Bussei.jp (https://bussei.jp/contact)'}),timeout=180) as res, part.open('wb') as out:
                shutil.copyfileobj(res,out)
            verify(part,sha)
            part.rename(target)
    print(name,'verified')
