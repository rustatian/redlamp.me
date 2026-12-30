import sys
from collections import Counter


def main() -> None:
    data = sys.stdin.read().split()
    s = data[0]
    t = data[1]
    if Counter(s) != Counter(t):
        sys.stdout.write("-1\n")
        return
    diff: dict[tuple[str, str], int] = {}
    bad = 0
    for a, b in zip(s, t):
        if a != b:
            key = (a, b)
            diff[key] = diff.get(key, 0) + 1
            bad += 1
    two = 0
    for x, y in (("a", "b"), ("a", "c"), ("b", "c")):
        ab = diff.get((x, y), 0)
        ba = diff.get((y, x), 0)
        two += ab if ab < ba else ba
    rem = bad - 2 * two
    sys.stdout.write(f"{two + 2 * (rem // 3)}\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    s = r.Word("abc", 1, 200_000)
    t = r.Word("abc", 1, 200_000)
    Need(len(s) == len(t))
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)
    alpha = "abc"

    def shuffle_str(s: str) -> str:
        arr = list(s)
        for i in range(len(arr) - 1, 0, -1):
            j = Between(random, 0, i)
            arr[i], arr[j] = arr[j], arr[i]
        return "".join(arr)

    s_big = "".join(alpha[Between(random, 0, 2)] for _ in range(100_000))
    return [
        Lines(["a", "a"]),
        Lines(["a", "b"]),
        Lines(["abc", "bca"]),
        Lines(["abc", "cba"]),
        Lines(["abcabc", "bcabca"]),
        Lines(["aabbcc", "bccaab"]),
        Lines(["".join(alpha[Between(random, 0, 2)] for _ in range(50)), "".join(alpha[Between(random, 0, 2)] for _ in range(50))]),
        Lines([s_big, shuffle_str(s_big)]),
        Lines(["abc" * 60_000, "bca" * 60_000]),
        Lines(["a" * 100_000 + "b" * 100_000, "b" * 100_000 + "a" * 100_000]),
        Lines(["a" * 100_000 + "c" * 100_000, "c" * 100_000 + "a" * 100_000]),
        Lines(["a" * 50_000 + "b" * 50_000, "a" * 49_999 + "b" * 50_001]),
    ]
