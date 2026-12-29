"""Custom output checker for ro23-1a (Утро в марсианском саду)."""

from __future__ import annotations

from constraints import split_tokens


def check(raw_input: str, expected: str, output: str) -> bool:
    """Validate student output for ro23-1a against input and official expected output."""
    in_tokens = split_tokens(raw_input)
    want_tokens = split_tokens(expected)
    got_tokens = split_tokens(output)

    if len(in_tokens) != 1:
        return False
    s = in_tokens[0]
    if len(s) < 3:
        return False

    if want_tokens == [":("]:
        return got_tokens == [":("]

    if len(want_tokens) != 3 or len(got_tokens) != 3:
        return False

    s1, s2, s3 = got_tokens
    if not s1 or not s2 or not s3:
        return False
    if s1 + s2 + s3 != s:
        return False

    return (s1 <= s2 and s3 <= s2) or (s2 <= s1 and s2 <= s3)
