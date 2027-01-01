"""Validate the private curation manifest for a reviewed UTC schedule."""
import hashlib
import re
from datetime import date, timedelta

ID = re.compile(r'[a-z0-9][a-z0-9-]{0,39}')
SHA256 = re.compile(r'[a-f0-9]{64}')


def validate_schedule(curated, words, provenance):
    if type(curated.get('scheduleVersion')) is not int or curated['scheduleVersion'] != 1:
        raise ValueError('Expected scheduleVersion 1')
    if not ID.fullmatch(curated.get('scoringVersion', '')):
        raise ValueError('Expected a versioned scoring identifier')
    for key, source in [('modelSha256', 'model_sha256'), ('vocabularySha256', 'vocabulary_sha256')]:
        expected = curated.get(key, '')
        if not SHA256.fullmatch(expected) or provenance.get(source) != expected:
            raise ValueError(f'Reviewed {key} does not match embedding metadata')
    vocab_hash = hashlib.sha256('\n'.join(words).encode()).hexdigest()
    if vocab_hash != curated['vocabularySha256']:
        raise ValueError('Reviewed vocabulary does not match actual ordered vocabulary')

    courses = curated.get('courses')
    if not isinstance(courses, list) or len(courses) < 7:
        raise ValueError('Approved schedule requires at least seven consecutive dates')
    vocab = set(words)
    holes = set()
    targets = set()
    for hole in curated['holes']:
        hole_id = hole.get('id', '')
        target, start = hole.get('target'), hole.get('startWord')
        if not ID.fullmatch(hole_id) or hole_id in holes:
            raise ValueError('Hole IDs must be valid and unique')
        if hole.get('approved') is not True:
            raise ValueError(f'Hole {hole_id} needs manual approval')
        if target not in vocab or start not in vocab or target == start or target in targets:
            raise ValueError(f'Hole {hole_id} has a missing, invalid or repeated target/start')
        if type(hole.get('par')) is not int or hole['par'] < 1 or not hole.get('hint', '').strip():
            raise ValueError(f'Hole {hole_id} needs a positive par and a clue')
        if type(hole.get('maxScore')) is not int or not hole['par'] <= hole['maxScore'] <= 100:
            raise ValueError(f'Hole {hole_id} needs an explicit maximum score between par and 100')
        hints = [hole['hint'], *hole.get('extraHints', [])]
        if any(re.search(rf'\b{re.escape(target)}\b', hint, re.IGNORECASE) for hint in hints):
            raise ValueError(f'Hole {hole_id} has a clue containing its answer')
        holes.add(hole_id)
        targets.add(target)

    seen = set()
    previous = None
    for course in courses:
        day = date.fromisoformat(course['date'])
        if day.isoformat() != course['date'] or (previous and day - previous != timedelta(days=1)):
            raise ValueError('Schedule dates must be consecutive, ordered and formatted YYYY-MM-DD')
        previous = day
        ids = course['holeIds']
        if not isinstance(ids, list) or len(ids) != 3:
            raise ValueError('Each date must have exactly three holes in play order')
        for hole_id in ids:
            if hole_id not in holes or hole_id in seen:
                raise ValueError('Every scheduled hole must exist and appear exactly once')
            seen.add(hole_id)
    if seen != holes:
        raise ValueError('Approved banks may only contain scheduled holes')
    return courses
