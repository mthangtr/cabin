import io
import math
import tempfile
import unittest
import wave
from array import array
from pathlib import Path
from audio_fit import fit

class FitSpeech(unittest.TestCase):
    def test_short_and_long_cues_keep_tail_without_hard_edges(self):
        rate = 24000
        # A different tone in the last quarter detects truncation.
        samples = array('h', (int(15000*math.cos(2*math.pi*(440 if n<rate*1.5 else 880)*n/rate))
                              for n in range(rate*2)))
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory)/'raw.wav'
            with wave.open(str(path),'wb') as stream:
                stream.setparams((1,2,rate,0,'NONE',''))
                stream.writeframes(samples.tobytes())
            for span in (4, 1.6, .85):
                with self.subTest(span=span), wave.open(io.BytesIO(fit(path,span))) as wav:
                    data=array('h',wav.readframes(wav.getnframes()))
                    self.assertLess(len(data)/rate,span-.06)
                    self.assertEqual((data[0],data[-1]),(0,0))
                    tail=data[-2400:-480]
                    cycles=sum(a<0<=b for a,b in zip(tail,tail[1:]))
                    self.assertAlmostEqual(cycles*rate/len(tail),880,delta=45)

if __name__=='__main__':
    unittest.main()
