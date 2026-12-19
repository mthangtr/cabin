from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import hashlib,subprocess,shutil
root=Path.home()/'.cache/huggingface/hub/models--mlx-community--Qwen3-4B-Instruct-2507-4bit'
dest=root/'snapshots'/(root/'refs/main').read_text().strip()/'model.safetensors'
if dest.exists():quit()
size=2263022417
step=16000000
def fetch(start):
    end=min(size,start+step)-1
    path=Path(f'parts/{start}')
    if not path.exists() or path.stat().st_size!=end-start+1:
        subprocess.run(['curl','-fLsS','--retry-all-errors','--retry','5','--max-time','240','-r',f'{start}-{end}','-o',str(path),'https://huggingface.co/mlx-community/Qwen3-4B-Instruct-2507-4bit/resolve/main/model.safetensors'],check=True)
    assert path.stat().st_size==end-start+1
    return path
Path('parts').mkdir(exist_ok=True)
with ThreadPoolExecutor(16) as pool:
    paths=list(pool.map(fetch,range(0,size,step)))
tmp=Path('weights.tmp')
with tmp.open('wb') as out:
    for p in paths:
        out.write(p.read_bytes())
with tmp.open('rb') as f:
    assert hashlib.file_digest(f,'sha256').hexdigest()=='2a73c6c248601ab904e035548abd8e6abb65ea27dcb5f342fb0a8910eb44173f'
tmp.replace(dest)
for p in paths:p.unlink()
