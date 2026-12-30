#!/usr/bin/env python3
"""Produce a deterministic, filtered embedding vocabulary. Requires numpy, GloVe plaintext.

Usage: python scripts/build_embeddings.py --glove /path/to/glove.6B.100d.txt --max-words 50000
"""
import argparse
import hashlib
import json
import re
from pathlib import Path
import numpy as np

TOKEN = re.compile(r"^[a-z]+$")

def extract(path: Path, limit: int, dimensions: int):
    selected, vectors, rejected = [], [], {"invalid": 0, "duplicate": 0, "vector": 0}
    seen = set()
    digest = hashlib.sha256()
    with path.open('rb') as src:
        for raw in src:
            digest.update(raw)
            if len(selected) >= limit:
                # Continue hashing the whole source without parsing more records.
                continue
            try:
                pieces = raw.decode('utf8').strip().split()
                token, values = pieces[0], pieces[1:]
            except (UnicodeDecodeError, IndexError):
                rejected['invalid'] += 1
                continue
            if not TOKEN.fullmatch(token) or len(token) > 30 or len(token) < 2:
                rejected['invalid'] += 1
                continue
            if token in seen:
                rejected['duplicate'] += 1
                continue
            if len(values) != dimensions:
                rejected['vector'] += 1
                continue
            try:
                vector = np.asarray(values, dtype=np.float32)
                length = float(np.linalg.norm(vector))
                if not np.isfinite(length) or length <= 0 or not np.all(np.isfinite(vector)):
                    raise ValueError('bad vector')
            except (ValueError, OverflowError):
                rejected['vector'] += 1
                continue
            selected.append(token)
            vectors.append(vector / length)
            seen.add(token)
    return selected, np.stack(vectors), digest.hexdigest(), rejected

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--glove', type=Path, required=True)
    parser.add_argument('--max-words', type=int, default=50000)
    parser.add_argument('--dimensions', type=int, default=100)
    parser.add_argument('--out', type=Path, default=Path('data/generated/embeddings.npz'))
    parser.add_argument('--expected-sha256', help='Optional provenance checksum: reject unexpected model files')
    args = parser.parse_args()
    if args.max_words < 2 or args.max_words > 65000: parser.error('--max-words must be 2..65000')
    words, matrix, sha, rejected = extract(args.glove, args.max_words, args.dimensions)
    if args.expected_sha256 and sha != args.expected_sha256: parser.error('Model checksum mismatch')
    args.out.parent.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(args.out, words=np.array(words, dtype='U31'), vectors=matrix)
    meta={"model_file": args.glove.name,"model_sha256":sha,"dimensions":args.dimensions,"vocabulary_size":len(words),"excluded":rejected,"order":"source-file-first-valid-occurrence", "normalization":"float32 L2", "vocabulary_sha256":hashlib.sha256('\n'.join(words).encode()).hexdigest()}
    args.out.with_suffix('.json').write_text(json.dumps(meta,indent=2)+'\n')
    print(json.dumps(meta,indent=2))
if __name__=='__main__': main()
