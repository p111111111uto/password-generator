import math
import re
import unittest
from collections import Counter
from itertools import product

from generator import LOOKALIKES, generate, rate

DEFAULTS = {
    "style": "random",
    "count": 1,
    "length": 16,
    "words": 5,
    "uppercase": True,
    "lowercase": True,
    "numbers": True,
    "symbols": True,
    "avoid_lookalikes": True,
}
ONLY_NUMBERS = {"uppercase": False, "lowercase": False, "symbols": False, "avoid_lookalikes": False}


def make(**options):
    return generate(**{**DEFAULTS, **options})


def texts(**options):
    return [password["text"] for password in make(**options)["passwords"]]


class GeneratorTest(unittest.TestCase):
    def test_count_and_length(self):
        for length in (4, 16, 64):
            passwords = texts(count=50, length=length)
            self.assertEqual({len(p) for p in passwords}, {length})
            self.assertEqual(len(set(passwords)), 50)

    def test_lookalikes_are_avoided_only_when_asked(self):
        for style, lowercase in product(("random", "readable"), (True, False)):
            avoided = "".join(texts(style=style, lowercase=lowercase, count=500))
            self.assertTrue(LOOKALIKES.isdisjoint(avoided))
            allowed = "".join(texts(style=style, count=500, avoid_lookalikes=False))
            self.assertFalse(LOOKALIKES.isdisjoint(allowed))

    def test_random_uses_exactly_the_chosen_types(self):
        types = {"uppercase": "[A-Z]", "lowercase": "[a-z]", "numbers": "[0-9]", "symbols": "[^A-Za-z0-9]"}
        for flags in product((True, False), repeat=4):
            if not any(flags):
                continue
            chosen = dict(zip(types, flags))
            for password in texts(**chosen, count=100, length=4):
                found = {kind: bool(re.search(pattern, password)) for kind, pattern in types.items()}
                self.assertEqual(found, chosen, password)

    def test_readable_follows_the_chosen_types(self):
        for options, pattern in (
            ({}, r"[A-Z][a-z]+\d-[A-Z][a-z]+\d"),
            ({"uppercase": False}, r"[a-z]+\d-[a-z]+\d"),
            ({"lowercase": False}, r"[A-Z]+\d-[A-Z]+\d"),
            ({"numbers": False}, r"[A-Z][a-z]+-[A-Z][a-z]+"),
            ({"symbols": False}, r"[A-Z][a-z]+\d[A-Z][a-z]+\d"),
        ):
            for password in texts(style="readable", words=2, count=100, **options):
                self.assertRegex(password, f"^{pattern}$")

    def test_lookalikes_are_spelled_out(self):
        password = make(**ONLY_NUMBERS, length=64)["passwords"][0]
        names = {"0": "zero", "1": "one", "2": "two", "5": "five", "6": "six", "8": "eight"}
        in_order = [char for char in dict.fromkeys(password["text"]) if char in names]
        self.assertEqual(password["lookalikes"], [{"char": c, "name": names[c]} for c in in_order])

    def test_impossible_choices_are_explained(self):
        none = dict.fromkeys(("uppercase", "lowercase", "numbers", "symbols"), False)
        with self.assertRaisesRegex(ValueError, "at least one"):
            make(**none)
        with self.assertRaisesRegex(ValueError, "uppercase or lowercase"):
            make(**{**none, "numbers": True}, style="readable")

    def test_strength(self):
        self.assertAlmostEqual(make(**ONLY_NUMBERS, length=6)["bits"], math.log2(10**6))
        mixed = make(**{**ONLY_NUMBERS, "lowercase": True}, length=4)["bits"]
        self.assertAlmostEqual(mixed, math.log2(36**4 - 26**4 - 10**4))

        self.assertEqual([rate(b) for b in (49.9, 50, 69.9, 70)], ["Weak", "Average", "Average", "Strong"])
        for length, expected in ((8, "Weak"), (9, "Average"), (11, "Average"), (12, "Strong")):
            self.assertEqual(make(length=length)["strength"], expected)
        for words, expected in ((3, "Weak"), (4, "Average"), (5, "Strong")):
            self.assertEqual(make(style="readable", words=words)["strength"], expected)

    def test_characters_are_drawn_evenly(self):
        counts = Counter("".join(texts(**ONLY_NUMBERS, length=64, count=2000)))
        # 12,800 expected each; 5% is about six standard deviations.
        for digit in "0123456789":
            self.assertAlmostEqual(counts[digit], 12800, delta=640)


if __name__ == "__main__":
    unittest.main()
