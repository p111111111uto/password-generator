"""Password generation and strength rating.

Runs in the browser through Pyodide, and uses only the standard library so it
also runs (and is tested) as ordinary Python.
"""

import math
import random
import string
from itertools import combinations
from pathlib import Path

WORDS = Path(__file__).with_name("words.txt").read_text().split()

CHARACTERS = {
    "uppercase": string.ascii_uppercase,
    "lowercase": string.ascii_lowercase,
    "numbers": string.digits,
    "symbols": string.punctuation,
}

# Never generated while avoid_lookalikes is on.
LOOKALIKES = set("0O1lI|`'\",.;:")

# Pointed out and spelled out whenever they appear in a password.
SPELLED_OUT = {
    "0": "zero",
    "O": "capital o",
    "1": "one",
    "l": "lowercase L",
    "I": "capital i",
    "|": "vertical bar",
    "2": "two",
    "Z": "capital z",
    "5": "five",
    "S": "capital s",
    "6": "six",
    "G": "capital g",
    "8": "eight",
    "B": "capital b",
    "`": "backtick",
    "'": "apostrophe",
    '"': "double quote",
    ",": "comma",
    ".": "period",
    ";": "semicolon",
    ":": "colon",
}

# The operating system's secure source. In the browser this is crypto.getRandomValues.
secure = random.SystemRandom()


def generate(
    *,
    style,
    count,
    length,
    words,
    uppercase,
    lowercase,
    numbers,
    symbols,
    avoid_lookalikes,
):
    """Return `count` passwords and the strength they share.

    `style` is "random" (uses `length`, in characters) or "readable" (uses `words`).
    Raises ValueError, with a message meant for the user, if the options can't work.
    """
    chosen = {
        "uppercase": uppercase,
        "lowercase": lowercase,
        "numbers": numbers,
        "symbols": symbols,
    }
    if style == "readable":
        create, bits = _readable(words, chosen, avoid_lookalikes)
    else:
        create, bits = _random(length, chosen, avoid_lookalikes)

    return {
        "passwords": [_describe(create()) for _ in range(count)],
        "bits": bits,
        "strength": rate(bits),
    }


def rate(bits):
    if bits < 50:
        return "Weak"
    if bits < 70:
        return "Average"
    return "Strong"


def _describe(password):
    in_order = dict.fromkeys(password)
    return {
        "text": password,
        "lookalikes": [
            {"char": char, "name": SPELLED_OUT[char]} for char in in_order if char in SPELLED_OUT
        ],
    }


def _allowed(characters, avoid_lookalikes):
    return [c for c in characters if not (avoid_lookalikes and c in LOOKALIKES)]


def _random(length, chosen, avoid_lookalikes):
    sets = [_allowed(CHARACTERS[kind], avoid_lookalikes) for kind in CHARACTERS if chosen[kind]]
    if not sets:
        raise ValueError("Choose at least one character type.")
    pool = [char for characters in sets for char in characters]

    def create():
        # Redraw until every chosen type appears, which keeps all valid passwords equally likely.
        while True:
            password = secure.choices(pool, k=length)
            if all(any(char in characters for char in password) for characters in sets):
                return "".join(password)

    # Count the passwords create() can return: all of them, minus those missing a type
    # (inclusion-exclusion).
    possible = sum(
        (-1) ** size * (len(pool) - sum(map(len, missing))) ** length
        for size in range(len(sets) + 1)
        for missing in combinations(sets, size)
    )
    return create, math.log2(possible)


def _readable(count, chosen, avoid_lookalikes):
    if chosen["uppercase"] and chosen["lowercase"]:
        words = [word.capitalize() for word in WORDS]
    elif chosen["uppercase"]:
        words = [word.upper() for word in WORDS]
    elif chosen["lowercase"]:
        words = WORDS
    else:
        raise ValueError("Readable passwords need uppercase or lowercase letters.")
    if avoid_lookalikes:
        words = [word for word in words if LOOKALIKES.isdisjoint(word)]

    digits = _allowed(string.digits, avoid_lookalikes) if chosen["numbers"] else [""]
    separator = "-" if chosen["symbols"] else ""

    def create():
        return separator.join(
            secure.choice(words) + secure.choice(digits) for _ in range(count)
        )

    return create, count * math.log2(len(words) * len(digits))
