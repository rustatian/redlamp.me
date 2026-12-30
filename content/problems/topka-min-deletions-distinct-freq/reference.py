import sys
from collections import Counter


def main() -> None:
    s = sys.stdin.read().strip()
    freqs = sorted(Counter(s).values(), reverse=True)
    cap = len(s)
    deleted = 0
    for f in freqs:
        target = f if f < cap else cap
        deleted += f - target
        cap = target - 1 if target > 0 else 0
    sys.stdout.write(f"{deleted}\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import LOWER, Reader

    r = Reader(raw_input)
    r.Word(LOWER, 1, 200_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)
    alpha = "abcdefghijklmnopqrstuvwxyz"
    return [
        Lines(["a"]),
        Lines(["aab"]),
        Lines(["aaabbbccc"]),
        Lines(["abcde"]),
        Lines(["aabbccddeeff"]),
        Lines([alpha]),
        Lines(["".join(alpha[Between(random, 0, 4)] for _ in range(50))]),
        Lines(["".join(alpha[Between(random, 0, 25)] for _ in range(500))]),
        Lines([alpha * 7000]),
        Lines(["a" * 200_000]),
        Lines(["".join(alpha[Between(random, 0, 25)] for _ in range(100_000))]),
        Lines(["".join(ch * 1000 for ch in alpha)]),
    ]
