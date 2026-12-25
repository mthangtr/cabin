from phrasing import phrases
from terms import spoken, strip_speaker_marks
from audio_fit import fit
import base64, hashlib, json, re, subprocess, tempfile, time
from pathlib import Path
from typing import Literal
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from youtube_transcript_api import YouTubeTranscriptApi
from translate import translate, key, warm
from threading import Lock, Timer, current_thread
from contextlib import asynccontextmanager
import os

IDLE_SECONDS = int(os.getenv('CABIN_IDLE_SECONDS', '900'))
if IDLE_SECONDS <= 0:
    raise ValueError('CABIN_IDLE_SECONDS must be positive')

@asynccontextmanager
async def lifespan(app):
    try:
        yield
    finally:
        with speech_lock:
            release_voice()


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=['127.0.0.1'])
cache = Path('cache')
cache.mkdir(exist_ok=True)
speech_lock = Lock()

def group(rows):
    result = []
    for row in rows:
        line = re.sub(r'\[[^]]*\]|♪', '', row.text).strip()
        if not line:
            continue
        start, end = row.start, row.start + row.duration
        if result and start - result[-1]['end'] < .8 and end-result[-1]['start'] < 9 and not re.search(r'[.!?]$',result[-1]['text']):
            result[-1]['text'] += ' '+line
            result[-1]['end'] = end
        else:
            result.append(dict(start=start,end=end,text=line))
    for a,b in zip(result,result[1:]):
        a['end'] = min(b['start'],a['end']+.35)
    return [a for a in result if a['end']-a['start']>.15]

@app.get('/transcript/{vid}')
def transcript(vid:str):
    if not re.fullmatch('[a-zA-Z0-9_-]{11}',vid):
        raise HTTPException(400)
    path=cache/(vid+'.json')
    if path.exists():
        return phrases(json.loads(path.read_text()))
    try:
        rows=group(YouTubeTranscriptApi().fetch(vid,languages=['en','en-US','en-GB']))
    except Exception as e:
        print(type(e).__name__)
        raise HTTPException(422,'Không lấy được transcript tiếng Anh')
    if rows:
        path.write_text(json.dumps(rows))
    return phrases(rows)

engine = None
idle_timer = None

@app.get('/health')
def health():
    worker = engine
    return dict(ready=True, idle_seconds=IDLE_SECONDS,
                voice_loaded=worker is not None and worker.poll() is None)

# All mutations of engine and idle_timer happen under speech_lock.
def release_voice():
    global engine, idle_timer
    if idle_timer:
        idle_timer.cancel()
        idle_timer = None
    if engine:
        engine.stdin.close()
        try:
            engine.wait(timeout=5)
        except subprocess.TimeoutExpired:
            engine.kill()
            engine.wait()
        engine.stdout.close()
        engine = None
        print('VieNeu released', flush=True)

def expire_voice():
    with speech_lock:
        # A cancelled timer may already have been waiting for the lock.
        if current_thread() is idle_timer:
            release_voice()

def render_voice(key, text, path):
    global idle_timer
    if idle_timer:
        idle_timer.cancel()
        idle_timer = None
    try:
        neural_voice(key, text, path)
    finally:
        if engine:
            idle_timer = Timer(IDLE_SECONDS, expire_voice)
            idle_timer.daemon = True
            idle_timer.start()

def neural_voice(key, text, path):
    global engine
    if engine is None or engine.poll() is not None:
        engine = subprocess.Popen(['.voice/bin/python', '-u', 'voice.py'],
                                  stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    engine.stdin.write(json.dumps([key, text, str(path)]) + '\n')
    engine.stdin.flush()
    for line in engine.stdout:
        if line.strip() == 'CABIN_OK':
            return
        if line.strip() == 'CABIN_ERROR':
            break
    raise HTTPException(503, 'VieNeu không tạo được âm thanh')

@app.get('/speech/{vid}/{index}')
def speech(background: BackgroundTasks,vid:str,index:int,voice:Literal['mai_anh','ngoc_huyen','linh']='ngoc_huyen'):
    if not re.fullmatch('[a-zA-Z0-9_-]{11}',vid) or not (cache/(vid+'.json')).exists():
        raise HTTPException(404)
    rows=transcript(vid)
    if not 0<=index<len(rows):
        raise HTTPException(404)
    row=rows[index]
    translation=translate(rows,index)
    vi=spoken(translation)
    version='v5' if re.search(r'\bagents?\b',vi,re.I) else 'v4'
    if 'useeffect' in vi or 'Đun' in vi:
        version='v6'
    if translation != strip_speaker_marks(translation):
        version += "-speaker1"
    path=cache/(hashlib.sha256((version+voice+key(row)).encode()).hexdigest()+'.wav')
    fitted=cache/('fit4-'+path.name)
    background.add_task(warm,rows,index+1)
    if fitted.exists():
        return base64.b64encode(fitted.read_bytes()).decode()
    t=time.monotonic()
    with speech_lock:
        if not path.exists():
            with tempfile.TemporaryDirectory() as d:
                if voice != 'linh':
                    render_voice(voice, vi, d+'/out.wav')
                else:
                    src=d+'/voice.aiff'
                    subprocess.run(['say','-v','Linh','-r','190','-o',src,'-f','-'],input=vi.encode(),check=True)
                    subprocess.run(['ffmpeg','-loglevel','error','-i',src,'-ar','24000','-ac','1',d+'/out.wav'],check=True)
                with tempfile.NamedTemporaryFile(dir=cache,delete=False) as tmp:
                    tmp.write(Path(d+'/out.wav').read_bytes())
                Path(tmp.name).replace(path)
            print('Speech rendered in', round(time.monotonic()-t,2), flush=True)
    data=fit(path,row['end']-row['start'])
    with tempfile.NamedTemporaryFile(dir=cache,delete=False) as tmp:
        tmp.write(data)
    Path(tmp.name).replace(fitted)
    return base64.b64encode(data).decode()
