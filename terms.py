"""Keep the written translation separate from speech-only pronunciations."""
import re

def terminology(source, text):
    if re.search(r'\bagents?\b', source, re.I):
        text = re.sub(r'\btác tử\b|\btác nhân(?=\s+AI\b)', 'agent', text, flags=re.I)
    return text

def strip_speaker_marks(text):
    # YouTube marks speaker changes with >>, sometimes HTML-escaped.
    return re.sub(r'\s*(?:>|&gt;){2,}\s*', ' ', text).strip()


def spoken(text):
    text = strip_speaker_marks(text)
    # Case-sensitive: "Ai" and "ai" are ordinary Vietnamese words.
    text = re.sub(r"\bagents\.md\b", "agents chấm em đi", text, flags=re.I)
    text = re.sub(r"\buseEffect\b", "useeffect", text)
    text = re.sub(r"\bAPI\b", "ây pi ai", text)
    text = re.sub(r"\bDune\b", "Đun", text)
    return re.sub(r'\bA\.?I\b', 'ây ai', text)
