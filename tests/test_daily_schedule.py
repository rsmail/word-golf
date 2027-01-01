import copy
import hashlib
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1] / 'scripts'))
from daily_schedule import validate_schedule


class DailyCurationTests(unittest.TestCase):
    def setUp(self):
        targets = ['test' + chr(97 + index) for index in range(21)]
        self.words = ['tee', *targets]
        model_sha = 'a' * 64
        vocabulary_sha = hashlib.sha256('\n'.join(self.words).encode()).hexdigest()
        self.provenance = {'model_sha256': model_sha, 'vocabulary_sha256': vocabulary_sha}
        holes = [
            {'id': f'hole-{index}', 'target': target, 'startWord': 'tee',
             'approved': True, 'par': 3, 'maxScore': 7, 'hint': 'Synthetic clue'}
            for index, target in enumerate(targets)
        ]
        self.curated = {
            'scheduleVersion': 1, 'scoringVersion': 'test-v1',
            'modelSha256': model_sha, 'vocabularySha256': vocabulary_sha, 'holes': holes,
            'courses': [
                {'date': f'2030-01-0{day + 1}', 'holeIds': [hole['id'] for hole in holes[day * 3:day * 3 + 3]]}
                for day in range(7)
            ]
        }

    def test_approved_layout_keeps_hole_order(self):
        self.curated['courses'][0]['holeIds'].reverse()
        actual = validate_schedule(self.curated, self.words, self.provenance)
        self.assertEqual(actual[0]['holeIds'], ['hole-2', 'hole-1', 'hole-0'])

    def test_missing_review_or_distinct_targets_fails_closed(self):
        for changes in (
            {'approved': False}, {'target': self.words[2]}, {'target': 'missing'},
            {'hint': 'The answer is TESTA.'}, {'maxScore': None}
        ):
            with self.subTest(changes=changes):
                invalid = copy.deepcopy(self.curated)
                invalid['holes'][0].update(changes)
                with self.assertRaises(ValueError):
                    validate_schedule(invalid, self.words, self.provenance)

    def test_requested_model_and_vocabulary_must_match_the_review(self):
        for words, provenance in (
            (self.words, {**self.provenance, 'model_sha256': 'b' * 64}),
            (list(reversed(self.words)), self.provenance)
        ):
            with self.assertRaises(ValueError):
                validate_schedule(self.curated, words, provenance)
