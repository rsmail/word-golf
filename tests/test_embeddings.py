import unittest
import tempfile
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parents[1]/'scripts'))
import numpy as np
from build_embeddings import extract
from build_puzzles import generate
class SemanticPipelineTests(unittest.TestCase):
    def test_filter_and_normalize(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'vectors.txt'
            p.write_text('river 1 0\nbridge 0.8 0.6\ninvalid! 1 0\nriver 0 1\nzero 0 0\nmovie 0 1\n')
            words,vectors,sha,rejected=extract(p,10,2)
            self.assertEqual(words,['river','bridge','movie'])
            self.assertAlmostEqual(float(np.linalg.norm(vectors[0])),1)
            self.assertEqual(rejected['duplicate'],1)
            self.assertEqual(rejected['vector'],1)
    def test_exact_and_deterministic_ties(self):
        words=['volcano','lava','eruption','ocean']
        e=np.array([[1,0],[0.8,0.6],[0.8,0.6],[0,1]],dtype=np.float32)
        h={'id':'h1','target':'volcano','startWord':'ocean','par':4,'hint':'nature'}
        ranks=generate(words,e,[h])[0]['ranks']
        self.assertEqual(ranks[0],0)
        self.assertEqual(ranks[1],1)
        self.assertEqual(ranks[2],2)
        self.assertEqual(ranks[3],3)
        self.assertEqual(generate(words,e,[h])[0]['ranks'],ranks)
    def test_unknown_word_rejected(self):
        with self.assertRaises(ValueError):generate(['river','boat'],np.eye(2,dtype=np.float32),[{'id':'h1','target':'ocean','startWord':'river'}])
if __name__=='__main__':unittest.main()
