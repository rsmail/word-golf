#!/usr/bin/env python3
"""Generate real cosine-similarity rankings; never publish the private output or unreviewed clues."""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np

def generate(words, vectors, holes):
    vocab = {w:i for i,w in enumerate(words)}
    if len(vocab) != len(words): raise ValueError('Duplicate vocabulary')
    if vectors.shape[0] != len(words): raise ValueError('Matrix shape mismatch')
    outputs=[]
    for hole in holes:
        target,start = hole['target'],hole['startWord']
        if target not in vocab or start not in vocab or start==target:
            raise ValueError(f'Missing or invalid target/start: {target}, {start}')
        similarities=vectors @ vectors[vocab[target]]
        similarities[vocab[target]]=float('inf')
        # Stable IDs break similarity ties deterministically, regardless of platform sorting.
        indices=np.lexsort((np.arange(len(words)), -similarities))
        ranks=np.empty(len(words),dtype=np.uint16 if len(words)<=65536 else np.uint32)
        ranks[indices]=np.arange(len(words),dtype=ranks.dtype)
        outputs.append({k:v for k,v in hole.items() if k in ('id','par','hint','startWord','target','maxScore','extraHints','hintCapPolicy')} | {'ranks':ranks.tolist()})
    return outputs

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--embeddings',type=Path,default=Path('data/generated/embeddings.npz'))
    parser.add_argument('--curation',type=Path,required=True)
    parser.add_argument('--out',type=Path,default=Path('data/generated/puzzles.json'))
    parser.add_argument('--approved',action='store_true',help='Allow a publication-ready schedule after human QA')
    args=parser.parse_args()
    data=np.load(args.embeddings)
    words=data['words'].tolist();vectors=data['vectors']
    curated=json.loads(args.curation.read_text())
    holes=curated['holes']
    dates=curated.get('dates',[])
    # Don't let the example repeated holes masquerade as an approved multi-day puzzle bank.
    if args.approved:
        if len(dates)<7 or len(holes)!=len(dates)*3:
            parser.error('Approved schedule requires seven dates and distinct 3 holes per date; see README')
        parser.error('Approval requires per-date hole partitioning not yet implemented; cannot publish')
    ranked=generate(words,vectors,holes)
    package={"mode":"real-unreviewed","scoringVersion":"glove-rank-v1","vocabulary":words,"holes":ranked,"dates":dates}
    if "rulesVersion" in curated:
        package["rulesVersion"] = curated["rulesVersion"]
    args.out.parent.mkdir(parents=True,exist_ok=True)
    payload=json.dumps(package,separators=(',',':'))
    args.out.write_text(payload)
    print(f'Wrote {len(ranked)} real-ranked candidate holes, {len(words)} tokens to {args.out} ({len(payload):,} bytes).')
    for h in ranked:
        sorted_indices=np.argsort(h['ranks'])[:12]
        print(f"{h['id']} target={h['target']}, start={h['startWord']}, nearest: {', '.join(words[i] for i in sorted_indices)}")
    print('NOT FOR PUBLIC RELEASE: manually review neighbors, hints, par and each target.')
if __name__=='__main__': main()
