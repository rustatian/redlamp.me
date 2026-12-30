import sys


def main() -> None:
    data = sys.stdin.read().split()
    q = int(data[0])
    s = data[1]
    n = len(s)
    if q < len(str(n)) + 1:
        sys.stdout.write("-1\n")
        return
    inf = 10**9
    dp = [[inf] * (q + 1) for _ in range(n + 1)]
    for c in range(q + 1):
        dp[0][c] = 0
    for i in range(1, n + 1):
        cnt = [0] * 26
        best = 0
        for j in range(i - 1, -1, -1):
            idx = ord(s[j]) - 97
            v = cnt[idx] + 1
            cnt[idx] = v
            if v > best:
                best = v
            length = i - j
            cost = len(str(length)) + 1
            if cost > q:
                continue
            edits = length - best
            prev = dp[j]
            cur = dp[i]
            for c in range(cost, q + 1):
                cand = prev[c - cost] + edits
                if cand < cur[c]:
                    cur[c] = cand
    ans = dp[n][q]
    sys.stdout.write(f"{-1 if ans >= inf else ans}\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import LOWER, Reader

    r = Reader(raw_input)
    r.Int(1, 120)
    r.Word(LOWER, 1, 120)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)
    alpha = "abcdef"

    def pack(q: int, s: str) -> str:
        return Lines([str(q), s])

    return [
        pack(1, "a"),
        pack(2, "a"),
        pack(2, "a" * 10),
        pack(3, "a" * 10),
        pack(3, "a" * 100),
        pack(4, "a" * 100),
        pack(6, "aaabbbccc"),
        pack(10, "".join(alpha[Between(random, 0, 2)] for _ in range(40))),
        pack(12, "".join(alpha[Between(random, 0, 3)] for _ in range(80))),
        pack(20, "".join(alpha[Between(random, 0, 5)] for _ in range(120))),
    ]
