import sys

M1, M2 = 1_000_000_007, 1_000_000_009
B1, B2 = 131, 137


def main() -> None:
    s = sys.stdin.read().strip()
    n = len(s)
    h1 = [0] * (n + 1)
    h2 = [0] * (n + 1)
    p1 = [1] * (n + 1)
    p2 = [1] * (n + 1)
    for i, ch in enumerate(s):
        code = ord(ch)
        h1[i + 1] = (h1[i] * B1 + code) % M1
        h2[i + 1] = (h2[i] * B2 + code) % M2
        p1[i + 1] = p1[i] * B1 % M1
        p2[i + 1] = p2[i] * B2 % M2

    def has_dup(length: int) -> bool:
        if length == 0:
            return True
        pw1 = p1[length]
        pw2 = p2[length]
        seen: set[int] = set()
        for i in range(n - length + 1):
            x = (h1[i + length] - h1[i] * pw1) % M1
            y = (h2[i + length] - h2[i] * pw2) % M2
            key = x * M2 + y
            if key in seen:
                return True
            seen.add(key)
        return False

    lo, hi = 0, n - 1
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if has_dup(mid):
            lo = mid
        else:
            hi = mid - 1
    sys.stdout.write(f"{lo}\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import LOWER, Reader

    r = Reader(raw_input)
    r.Word(LOWER, 2, 100_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)
    alpha = "abcdefghijklmnopqrstuvwxyz"
    return [
        Lines(["aa"]),
        Lines(["ab"]),
        Lines(["aaaa"]),
        Lines(["abcdef"]),
        Lines(["abacaba"]),
        Lines(["abcabcabc"]),
        Lines(["".join(alpha[Between(random, 0, 2)] for _ in range(100))]),
        Lines(["a" * 100_000]),
        Lines(["ab" * 40_000 + "c" + "ab" * 9_999]),
        Lines(["".join(alpha[Between(random, 0, 1)] for _ in range(50_000))]),
        Lines(["".join(alpha[Between(random, 0, 25)] for _ in range(100_000))]),
    ]
