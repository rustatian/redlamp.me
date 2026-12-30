import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    m = int(data[1])
    segs = [(int(data[2 + 2 * i]), int(data[3 + 2 * i])) for i in range(m)]
    filtered: list[tuple[int, int]] = []
    max_r = -1
    for l, r in sorted(segs, key=lambda s: (s[0], -s[1])):
        if r > max_r:
            filtered.append((l, r))
            max_r = r
    k_cnt = len(filtered)
    ans = n
    dp = [0] * k_cnt
    ptr = 0
    pref_gap = 0
    for k in range(k_cnt):
        lk, rk = filtered[k]
        while ptr < k and filtered[ptr][1] < lk - 1:
            cand = dp[ptr] - filtered[ptr][1]
            if cand < pref_gap:
                pref_gap = cand
            ptr += 1
        best = pref_gap + lk - 1
        for p in range(ptr, k):
            if dp[p] < best:
                best = dp[p]
        dp[k] = best + 1
        tail = dp[k] + (n - rk)
        if tail < ans:
            ans = tail
    sys.stdout.write(f"{ans}\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 10**9)
    m = r.Int(0, 3000)
    for _ in range(m):
        l = r.Int(1, n)
        r.Int(l, n)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(n: int, segs: list[tuple[int, int]]) -> str:
        return Lines([f"{n} {len(segs)}"] + [f"{l} {r}" for l, r in segs])

    return [
        pack(10**9, []),
        pack(10**9, [(1, 10**9)]),
        pack(10, [(1, 5), (6, 10)]),
        pack(10, [(1, 1), (2, 2), (3, 3)]),
        pack(100, [(1, 40), (20, 70), (50, 90), (80, 100)]),
        pack(3000, [(i, i + 500) for i in range(1, 2500)]),
        pack(10**9, [(1, 500_000_000), (499_999_990, 10**9)]),
        pack(10**6, [(l, min(10**6, l + Between(random, 10, 50_000))) for l in [Between(random, 1, 10**6) for _ in range(1000)]]),
        pack(50, [(i, i + 2) for i in range(1, 49, 2)]),
        pack(10**9, [(1, 10), (100, 1000), (10**9 - 5, 10**9)]),
    ]
