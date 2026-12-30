import sys


def can_split(s: str) -> bool:
    n = len(s)
    first = s[0]
    last = s[n - 1]
    for k in range(1, n - 1):
        if s[k] <= first and s[k] <= s[k + 1]:
            return True
    if s[1] >= first and s[1] > s[2]:
        return True
    for k in range(1, n - 1):
        if s[k] > first and (s[k] > s[k + 1] or s[k] >= last):
            return True
    mid = s[1 : n - 1]
    return mid >= first and mid >= last


def main() -> None:
    data = sys.stdin.read().split()
    q = int(data[0])
    out = ["YES" if can_split(data[i + 1]) else "NO" for i in range(q)]
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import LOWER, Need, Reader

    r = Reader(raw_input)
    q = r.Int(1, 1000)
    total = 0
    for _ in range(q):
        s = r.Word(LOWER, 3, 200_000)
        total += len(s)
        Need(total <= 200_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(words: list[str]) -> str:
        return Lines([str(len(words))] + words)

    alpha = "abcdefghijklmnopqrstuvwxyz"
    return [
        pack(["aaa", "aba", "aab", "baa", "abc", "cba"]),
        pack(["dcba", "zyxwvutsrqponmlkjihgfedcba"]),
        pack(["abbbbc", "a" + "b" * 50_000 + "c"]),
        pack(["a" + "b" * 50_000 + "b"]),
        pack(["c" + "b" * 50_000 + "a"]),
        pack(["".join(alpha[Between(random, 0, 2)] for _ in range(5)) for _ in range(100)]),
        pack(["".join(alpha[Between(random, 0, 3)] for _ in range(10)) for _ in range(50)]),
        pack(["a" * 100_000 + "z" + "a" * 99_999]),
        pack(["z" * 100_000 + "a" + "z" * 99_999]),
        pack(["ab" * 50_000 + "c"]),
        pack(["".join(alpha[Between(random, 0, 25)] for _ in range(200)) for _ in range(1000)]),
        pack(["aaab", "abaa", "bbab", "abab", "acbc"]),
    ]
