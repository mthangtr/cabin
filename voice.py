import sys, json, time, traceback
from pathlib import Path
import soundfile as sf
from vieneu import Vieneu

tts = Vieneu(mode="v3turbo", threads=2)
voices = {"mai_anh": "Mai Anh", "ngoc_huyen": "Ngọc Huyền"}

# VieNeu normalizes English words before applying these phoneme overrides.
pronunciations = {'useeffect': 'jˈuːz ɪfˈɛkt', 'agent': 'ˈəɪ dʒˈənt', 'agents': 'ˈəɪ dʒˈənts'}

def render(key, text, path):
    audio = tts.infer(text, voice=voices[key], max_chars=140, temperature=0.65, phoneme_dict=pronunciations)
    sf.write(path, audio, tts.sample_rate)

if __name__ == "__main__":
    if "--demo" in sys.argv:
        print(tts.list_preset_voices(), flush=True)
        for key in voices:
            t = time.monotonic()
            render(key, Path('sample.txt').read_text().strip(), key+'.wav')
            print(key, time.monotonic()-t, sf.info(key+'.wav').duration, flush=True)
    else:
        for line in sys.stdin:
            try:
                render(*json.loads(line))
                print("CABIN_OK", flush=True)
            except Exception:
                traceback.print_exc()
                print("CABIN_ERROR", flush=True)
