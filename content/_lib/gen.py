"""Shared Python 3.14 seeded test generator helpers ported from backend/internal/sets/gen.go."""

from __future__ import annotations

import json
import math
from collections.abc import Callable, Sequence
from typing import Any, TypeVar

T = TypeVar("T")


def Mulberry32(seed: int) -> Callable[[], float]:
    """Return a deterministic seeded PRNG in [0, 1) matching Go sets.Mulberry32 bit-for-bit."""
    state = seed & 0xFFFFFFFF

    def next_float() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        z = state
        z = ((z ^ (z >> 15)) * (z | 1)) & 0xFFFFFFFF
        z = (z ^ ((z + (((z ^ (z >> 7)) * (z | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return ((z ^ (z >> 14)) & 0xFFFFFFFF) / 4294967296.0

    return next_float


def From(n: int, f: Callable[[int], T]) -> list[T]:
    """Return [f(0), ..., f(n - 1)]."""
    return [f(i) for i in range(n)]


def Between(random: Callable[[], float], lo: int, hi: int) -> int:
    """Return a random integer in [lo, hi]."""
    return lo + math.floor(random() * (hi - lo + 1))


def List(random: Callable[[], float], n: int, lo: int, hi: int) -> list[int]:
    """Return n random integers in [lo, hi]."""
    return [Between(random, lo, hi) for _ in range(n)]


def _encode_py_literal(value: Any) -> str:
    if value is None:
        return "None"
    if isinstance(value, bool):
        return "True" if value else "False"
    if isinstance(value, int):
        return str(value)
    if isinstance(value, float):
        return repr(value)
    if isinstance(value, str):
        return json.dumps(value, ensure_ascii=False)
    if isinstance(value, (list, tuple)):
        return "[" + ",".join(_encode_py_literal(item) for item in value) + "]"
    raise TypeError(f"unsupported Call argument type: {type(value).__name__}")


def Call(*args: Any) -> str:
    """Encode call-mode arguments as a compact Python literal argument list."""
    return _encode_py_literal(list(args))


def Calls(cases: Sequence[Sequence[Any]]) -> list[str]:
    """Encode each sequence of call arguments as a Python literal argument list."""
    return [Call(*case) for case in cases]


def Join(a: Sequence[int]) -> str:
    """Format integers separated by a single space."""
    return " ".join(str(x) for x in a)


def Tests(blocks: Sequence[str]) -> str:
    """Format a multi-test stdio input with block count on the first line."""
    return f"{len(blocks)}\n" + "".join(blocks)


def Distinct(random: Callable[[], float], n: int, lo: int, hi: int) -> list[int]:
    """Return n different random integers in [lo, hi] in draw order."""
    seen: set[int] = set()
    values: list[int] = []
    while len(values) < n:
        x = Between(random, lo, hi)
        if x not in seen:
            seen.add(x)
            values.append(x)
    return values


def Permutation(random: Callable[[], float], n: int) -> list[int]:
    """Return 1..n in a Fisher-Yates random order matching Go sets.Permutation."""
    p = list(range(1, n + 1))
    for i in range(n - 1, 0, -1):
        j = Between(random, 0, i)
        p[i], p[j] = p[j], p[i]
    return p


def Shuffle(random: Callable[[], float], items: list[T]) -> list[T]:
    """Shuffle items in place with Fisher-Yates matching Go shuffle helpers."""
    for i in range(len(items) - 1, 0, -1):
        j = Between(random, 0, i)
        items[i], items[j] = items[j], items[i]
    return items


def Span(lo: int, hi: int) -> list[int]:
    """Return integers from lo to hi inclusive in ascending order."""
    return list(range(lo, hi + 1))


def Sample(random: Callable[[], float], n: int, lo: int, hi: int) -> list[int]:
    """Return n different integers in [lo, hi] via Fisher-Yates shuffle."""
    return Shuffle(random, Span(lo, hi))[:n]


def RandomText(random: Callable[[], float], n: int, alphabet: str) -> str:
    """Return a string of n random characters from alphabet."""
    hi = len(alphabet) - 1
    return "".join(alphabet[Between(random, 0, hi)] for _ in range(n))


def Repeat(times: int, next_fn: Callable[[], T]) -> list[T]:
    """Call next_fn times times and return the results."""
    return [next_fn() for _ in range(times)]


def Lines(rows: Sequence[str]) -> str:
    """Join lines with newlines and a trailing newline."""
    return "\n".join(rows) + "\n"


def RandomShape(random: Callable[[], float], n: int) -> list[int]:
    """Return a random rooted parent array on n vertices."""
    return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]


def PathShape(n: int) -> list[int]:
    """Return a path parent array [-1, 0, 1, ..., n - 2]."""
    return [v - 1 for v in range(n)]


def StarShape(n: int) -> list[int]:
    """Return a star parent array rooted at 0."""
    return [min(v, 1) - 1 for v in range(n)]


def ChainWithLeaves(n: int) -> list[int]:
    """Return a caterpillar parent array with a spine and attached leaves."""
    m = (n + 1) // 2
    return [v - 1 if v < m else v - m for v in range(n)]


def HeapShape(n: int) -> list[int]:
    """Return a complete binary heap parent array on n vertices."""
    return [(v + 1) // 2 - 1 for v in range(n)]


def RandomBinaryShape(random: Callable[[], float], n: int) -> list[int]:
    """Return a random rooted binary tree parent array on n vertices."""
    parent = [0] * n
    parent[0] = -1
    children = [0] * n
    free = [0]
    for v in range(1, n):
        i = Between(random, 0, len(free) - 1)
        p = free[i]
        parent[v] = p
        children[p] += 1
        if children[p] == 2:
            free[i] = free[-1]
            free.pop()
        free.append(v)
    return parent


def Labels(random: Callable[[], float], n: int, base: int, keep_root: bool) -> list[int]:
    """Return a random permutation of base..base+n-1, optionally keeping vertex 0 fixed."""
    label = [v + base for v in range(n)]
    first = 1 if keep_root else 0
    for i in range(n - 1, first, -1):
        j = Between(random, first, i)
        label[i], label[j] = label[j], label[i]
    return label


def ParentsOf(parent: Sequence[int], label: Sequence[int]) -> list[int]:
    """Relabel a parent array according to label."""
    parents = [0] * len(parent)
    for v, p in enumerate(parent):
        parents[label[v]] = -1 if p == -1 else label[p]
    return parents


def ShuffleEdges(
    random: Callable[[], float], edges: list[list[int]], flip: bool
) -> list[list[int]]:
    """Shuffle edge order and optionally flip edge directions."""
    for i in range(len(edges) - 1, -1, -1):
        j = Between(random, 0, i)
        edges[i], edges[j] = edges[j], edges[i]
        if flip and random() < 0.5:
            edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
    return edges


def TreeEdges(
    random: Callable[[], float], parent: Sequence[int], base: int, keep_root: bool
) -> list[list[int]]:
    """Convert a parent array into relabeled shuffled undirected tree edges."""
    label = Labels(random, len(parent), base, keep_root)
    edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
    return ShuffleEdges(random, edges, True)


def StarEdges(random: Callable[[], float], n: int, center: int) -> list[list[int]]:
    """Return shuffled undirected edges of a 1-indexed star tree centered at center."""
    edges = [[center, v] for v in range(1, n + 1) if v != center]
    return ShuffleEdges(random, edges, True)
