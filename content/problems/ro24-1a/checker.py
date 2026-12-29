"""Custom output checker for ro24-1a (Замечательные частицы)."""

from __future__ import annotations

from constraints import parse_int_token, split_tokens

_ALLOWED = frozenset("abcd")


def check(raw_input: str, expected: str, output: str) -> bool:
    """Validate student output for ro24-1a against input and optimal expected output."""
    in_tokens = split_tokens(raw_input)
    want_tokens = split_tokens(expected)
    got_tokens = split_tokens(output)

    if len(in_tokens) != 2 or len(want_tokens) != 1 or len(got_tokens) != 1:
        return False

    n = parse_int_token(in_tokens[0], signed=False)
    s = in_tokens[1]
    if n is None or n <= 0 or len(s) != n:
        return False

    want = want_tokens[0]
    got = got_tokens[0]

    if n < 6:
        return want == ":(" and got == ":("

    if want == ":(" or got == ":(" or len(want) != n or len(got) != n:
        return False

    if any(ch not in _ALLOWED for ch in want) or any(ch not in _ALLOWED for ch in got):
        return False

    counts = [0, 0, 0, 0]
    for ch in got:
        counts[ord(ch) - 97] += 1
    if len(set(counts)) != 4:
        return False

    want_cost = sum(1 for a, b in zip(s, want) if a != b)
    got_cost = sum(1 for a, b in zip(s, got) if a != b)
    return got_cost == want_cost
