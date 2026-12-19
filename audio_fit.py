"""Fit a complete utterance to its cue, leaving room for browser startup."""
import io
import subprocess
import wave
from pathlib import Path

def fit(raw: Path, seconds: float) -> bytes:
    with wave.open(str(raw)) as wav:
        duration = wav.getnframes() / wav.getframerate()
    window = seconds - min(.16, seconds * .12)
    filters = []
    ratio = duration / window
    while ratio > 2:
        filters.append('atempo=2')
        ratio /= 2
    # Ease rushed speech into the available space without stretching long silences.
    if ratio < .94 and seconds-duration > .65:
        ratio = max(.86, duration/(seconds-.40))
    if ratio > 1 or ratio < .94:
        filters.append(f'atempo={ratio:.6f}')
    # Reverse for a fade anchored to the real last sample, including any
    # rounding from atempo. Never truncate the final syllable with -t.
    filters.extend(['afade=t=in:d=0.009','areverse','afade=t=in:d=0.028','areverse'])
    data = subprocess.run(['ffmpeg','-v','error','-i',str(raw),'-af',','.join(filters),
                           '-ar','24000','-ac','1','-f','s16le','pipe:1'],
                          stdout=subprocess.PIPE,check=True,timeout=15).stdout
    if not data:
        raise ValueError('Empty speech')
    output=io.BytesIO()
    with wave.open(output,'wb') as wav:
        wav.setparams((1,2,24000,0,'NONE',''))
        wav.writeframes(data)
    return output.getvalue()
