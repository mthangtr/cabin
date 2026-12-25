import unittest
from terms import terminology, spoken
from phrasing import phrases

class LanguageTests(unittest.TestCase):
    def test_speaker_marks(self):
        self.assertEqual(spoken('>> Anh có gọi cho ai không? >> Có.'), 'Anh có gọi cho ai không? Có.')
        self.assertEqual(spoken('&gt;&gt;AI? >>>Có.'), 'ây ai? Có.')
        self.assertEqual(spoken('5 > 3, lớn hơn bình thường'), '5 > 3, lớn hơn bình thường')

    def test_glossary(self):
        self.assertEqual(terminology('AI agents', 'các tác tử AI'), 'các agent AI')
        self.assertEqual(terminology('risk factors','tác nhân gây bệnh'),'tác nhân gây bệnh')
        self.assertEqual(spoken('Ai hỏi ai về AI và OpenAI?'),'Ai hỏi ai về ây ai và OpenAI?')

    def test_spoken_technical_terms(self):
        self.assertEqual(spoken("AGENTS.md"), "agents chấm em đi")
        self.assertEqual(spoken('AI agent gọi API bằng useEffect.'),
                         'ây ai agent gọi ây pi ai bằng useeffect.')
        self.assertEqual(spoken('OpenAI, ai, APIClient'), 'OpenAI, ai, APIClient')

    def test_sentence_across_captions(self):
        rows=[dict(start=0,end=5,text='The point is'),dict(start=5,end=10,text='to help you. Next idea.'),
              dict(start=12,end=15,text='After a break.')]
        result=phrases(rows)
        self.assertIn('is to help you.',result[0]['text'])
        self.assertEqual(result[-1]['start'],12)
        self.assertEqual(' '.join(r['text'] for r in result),' '.join(r['text'] for r in rows))
        self.assertEqual(result,phrases(rows))

if __name__=='__main__':
    unittest.main()
