#!/usr/bin/env python3
"""Review private candidate ranking output before shipping."""
import argparse
import json
from pathlib import Path

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--data',type=Path,default=Path('data/generated/puzzles.json'))
    p.add_argument('--hole',default='h1')
    p.add_argument('--words',nargs='*',default=[])
    a=p.parse_args()
    bank=json.loads(a.data.read_text())
    hole=next(h for h in bank['holes'] if h['id']==a.hole)
    rank=hole['ranks'];vocab={w:i for i,w in enumerate(bank['vocabulary'])}
    print('PRIVATE PUZZLE REVIEW —',hole['id'])
    print('Hint:',hole['hint'],'| target:',hole['target'],'| start:',hole['startWord'])
    print('Top neighbors:')
    for i in sorted(range(len(rank)),key=rank.__getitem__)[:25]:print(f'  {rank[i]:6} {bank["vocabulary"][i]}')
    print('Requested guesses:')
    for w in [hole['startWord']]+a.words:print(f'  {w}: {rank[vocab[w]] if w in vocab else "NOT IN VOCAB"}')
if __name__=='__main__': main()
