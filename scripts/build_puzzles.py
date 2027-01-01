#!/usr/bin/env python3
"""Generate real cosine-similarity rankings; never publish the private output or unreviewed clues."""
import argparse
import hashlib
import json
import tempfile
from pathlib import Path
import numpy as np
from build_embeddings import file_sha256
from daily_schedule import validate_schedule

def generate(words, vectors, holes):
    vocab = {w:i for i,w in enumerate(words)}
    if len(vocab) != len(words): raise ValueError('Duplicate vocabulary')
    if vectors.ndim != 2 or vectors.shape[0] != len(words) or vectors.shape[1] < 1:
        raise ValueError('Matrix shape mismatch')
    if len(words) < 2 or not np.allclose(np.linalg.norm(vectors, axis=1), 1, rtol=1e-5):
        raise ValueError('Expected at least two finite, L2-normalized vectors')
    ids = np.arange(len(words))
    outputs=[]
    for hole in holes:
        target,start = hole['target'],hole['startWord']
        if target not in vocab or start not in vocab or start==target:
            raise ValueError(f'Missing or invalid target/start: {target}, {start}')
        # Accumulate in float64 so BLAS-specific float32 rounding does not order near ties.
        similarities = np.einsum('ij,j->i', vectors, vectors[vocab[target]], dtype=np.float64)
        similarities[vocab[target]]=float('inf')
        # Stable IDs break similarity ties deterministically, regardless of platform sorting.
        indices=np.lexsort((ids, -similarities))
        ranks=np.empty(len(words),dtype=np.uint16 if len(words)<=65536 else np.uint32)
        ranks[indices]=np.arange(len(words),dtype=ranks.dtype)
        outputs.append({k:v for k,v in hole.items() if k in ('id','par','hint','startWord','target','maxScore','extraHints','hintCapPolicy','approved')} | {'ranks':ranks.tolist()})
    return outputs


def load_embeddings(path):
    provenance = json.loads(path.with_suffix('.json').read_text(encoding='utf8'))
    if provenance.get('embeddings_sha256') != file_sha256(path):
        raise ValueError('Embedding artifact does not match its manifest. Rebuild the embeddings.')
    with np.load(path) as data:
        words = data['words'].tolist()
        vectors = data['vectors']
    vocabulary_hash = hashlib.sha256('\n'.join(words).encode('utf8')).hexdigest()
    if (provenance.get('vocabulary_sha256') != vocabulary_hash
            or vectors.shape != (len(words), provenance.get('dimensions'))
            or len(words) != provenance.get('vocabulary_size')):
        raise ValueError('Embedding vocabulary or dimensions do not match their manifest')
    return words, vectors, provenance


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--embeddings',type=Path,default=Path('data/generated/embeddings.npz'))
    parser.add_argument('--curation',type=Path,required=True)
    parser.add_argument('--out',type=Path,default=Path('data/generated/puzzles.json'))
    parser.add_argument('--approved',action='store_true',help='Allow a publication-ready schedule after human QA')
    args=parser.parse_args()
    try:
        curated = json.loads(args.curation.read_text(encoding='utf-8'))
        if args.approved and curated.get('scheduleVersion') != 1:
            raise ValueError('Approved schedules require scheduleVersion 1')
        words, vectors, provenance = load_embeddings(args.embeddings)
        if args.approved:
            courses = validate_schedule(curated, words, provenance)
        ranked = generate(words, vectors, curated['holes'])
    except (ValueError, TypeError, AttributeError, KeyError, OSError) as error:
        parser.error(str(error))
    package = {
        'mode': 'real-reviewed' if args.approved else 'real-unreviewed',
        'vocabulary': words, 'holes': ranked,
    }
    if args.approved:
        package.update(scheduleVersion=1, courses=courses)
    if "rulesVersion" in curated:
        package["rulesVersion"] = curated["rulesVersion"]
    if args.approved:
        package['scoringVersion'] = curated['scoringVersion']
    else:
        version_inputs = [provenance['model_sha256'], package]
        fingerprint = hashlib.sha256(
            json.dumps(version_inputs, sort_keys=True, separators=(',', ':')).encode('utf8')
        ).hexdigest()
        package['scoringVersion'] = f'cosine-rank-v1-{fingerprint[:16]}'
    package['provenance'] = provenance
    args.out.parent.mkdir(parents=True,exist_ok=True)
    payload=json.dumps(package,separators=(',',':'))
    with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=args.out.parent, delete=False) as output:
        temp_path = Path(output.name)
        output.write(payload)
    try:
        temp_path.replace(args.out)
    finally:
        temp_path.unlink(missing_ok=True)
    print(f'Wrote {len(ranked)} real-ranked candidate holes, {len(words)} tokens to {args.out} ({len(payload):,} bytes).')
    print('Keep this output private. Use inspect_puzzle.py for individual puzzle review.')
if __name__=='__main__': main()
