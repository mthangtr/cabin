"""Prefer sentence boundaries; preserve long source pauses and time anchors."""
import re

def phrases(rows):
    out=[]
    for row in rows:
        words=row['text'].split()
        if not words:
            continue
        start,end=row['start'],row['end']
        # Caption timestamps are approximate. Interpolate only inside a cue.
        breaks=[i for i,w in enumerate(words,1) if re.search(r'[.!?]["”]*$',w)]
        if not breaks or breaks[-1]!=len(words):
            breaks.append(len(words))
        previous=0
        for stop in breaks:
            left=start+(end-start)*previous/len(words)
            right=start+(end-start)*stop/len(words)
            text=' '.join(words[previous:stop])
            previous=stop
            last=out[-1] if out else None
            if last and left-last['end']<.55 and right-last['start']<=15 and (
                not re.search(r'[.!?]["”]*$',last['text'])
            ):
                last['text']+=' '+text
                last['end']=right
            else:
                out.append(dict(start=left,end=right,text=text))
    grouped=[]
    for item in out:
        prev=grouped[-1] if grouped else None
        if prev and item['start']-prev['end']<.55 and item['end']-prev['start']<=12 and (
            item['end']-prev['start']<=8 or prev['end']-prev['start']<3 or item['end']-item['start']<2.3
        ):
            prev['text']+=' '+item['text']
            prev['end']=item['end']
        else:
            grouped.append(item.copy())
    return grouped
