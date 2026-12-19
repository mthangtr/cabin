"""Fit a complete utterance to its cue, leaving room for browser startup."""
import io
import numpy as np
import subprocess
import wave
from pathlib import Path

def breathing_space(samples, rate, spare):
    """Lengthen existing internal quiet pauses, never vowels or the ending."""
    frame=rate//100
    blocks=samples[:len(samples)//frame*frame].reshape(-1,frame)
    quiet=np.mean(blocks.astype('f4')**2,axis=1)<250**2
    edges=np.diff(np.r_[0,quiet,0])
    sites=[]
    for left,right in zip(np.where(edges==1)[0],np.where(edges==-1)[0]):
        if left<5 or right>len(quiet)-5 or not 9<=right-left<=45:
            continue
        if sites and left-sites[-1][0]<90:
            continue
        center=(left+right)//2
        sites.append((center,min(.22,.52-(right-left)/100)))
    if not sites:
        return samples
    extra=min(.22,spare/len(sites))
    # Splice near a zero crossing so a breath doesn't create a click.
    cuts=[]
    for center,_ in sites:
        start=center*frame-frame
        region=samples[start:start+2*frame].astype('i4')
        cuts.append(start+1+np.argmin(abs(region[1:])+abs(region[:-1])))
    parts=np.split(samples,cuts)
    result=[parts[0]]
    for (_,limit),part in zip(sites,parts[1:]):
        result.extend([np.zeros(int(rate*min(limit,extra)),dtype='<i2'),part])
    return np.concatenate(result)

def fit(raw: Path, seconds: float) -> bytes:
    with wave.open(str(raw)) as wav:
        duration = wav.getnframes() / wav.getframerate()
        rate=wav.getframerate()
        pcm=wav.readframes(wav.getnframes())
        if wav.getnchannels()!=1 or wav.getsampwidth()!=2:
            raise ValueError('Expected mono PCM16')
    if seconds-duration>.7:
        pcm=breathing_space(np.frombuffer(pcm,dtype='<i2'),rate,seconds-duration-.55).tobytes()
        duration=len(pcm)/(2*rate)
    window = seconds - min(.16, seconds * .12)
    filters = []
    ratio = duration / window
    while ratio > 2:
        filters.append('atempo=2')
        ratio /= 2
    # Ease rushed speech into the available space without stretching long silences.
    if ratio < .94 and seconds-duration > .9:
        ratio = max(.965, duration/(seconds-.60))
    else:
        ratio=max(1,ratio)
    if ratio != 1:
        filters.append(f'atempo={ratio:.6f}')
    # Reverse for a fade anchored to the real last sample, including any
    # rounding from atempo. Never truncate the final syllable with -t.
    filters.extend(['afade=t=in:d=0.009','areverse','afade=t=in:d=0.028','areverse'])
    data = subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar',str(rate),'-ac','1','-i','pipe:0','-af',','.join(filters),
                           '-ar','24000','-ac','1','-f','s16le','pipe:1'],
                          input=pcm,stdout=subprocess.PIPE,check=True,timeout=15).stdout
    if not data:
        raise ValueError('Empty speech')
    output=io.BytesIO()
    with wave.open(output,'wb') as wav:
        wav.setparams((1,2,24000,0,'NONE',''))
        wav.writeframes(data)
    return output.getvalue()
