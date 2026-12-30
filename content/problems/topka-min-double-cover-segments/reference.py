import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    m = int(data[1])
    segs = [(int(data[2 + 2 * i]), int(data[3 + 2 * i])) for i in range(m)]
    filt: list[tuple[int, int]] = []
    max_r = -1
    for l, r in sorted(segs, key=lambda s: (s[0], -s[1])):
        if r > max_r:
            filt.append((l, r))
            max_r = r
    k_cnt = len(filt)
    if k_cnt == 0:
        sys.stdout.write(f"{2 * n}\n")
        return
    ls = [0] + [s[0] for s in filt]
    rs = [0] + [s[1] for s in filt]
    inf = 10**18
    dp = [[inf] * (k_cnt + 1) for _ in range(k_cnt + 1)]
    finish = [0] * (k_cnt + 1)
    ans = 2 * n
    prev_ptr = 0
    best_prev_gap = 0

    for j in range(1, k_cnt + 1):
        lj, rj = ls[j], rs[j]
        while prev_ptr < j and rs[prev_ptr] < lj - 1:
            g = finish[prev_ptr] - 2 * rs[prev_ptr]
            if g < best_prev_gap:
                best_prev_gap = g
            prev_ptr += 1
        start_val = best_prev_gap + 2 * (lj - 1)
        if start_val + 1 < dp[0][j]:
            dp[0][j] = start_val + 1
        if start_val + 2 < dp[j][j]:
            dp[j][j] = start_val + 2
        for p in range(prev_ptr, j):
            cost_one = finish[p] + 1
            if cost_one < dp[p][j]:
                dp[p][j] = cost_one
            gap = lj - 1 - rs[p]
            cost_two = finish[p] + (gap if gap > 0 else 0) + 2
            if cost_two < dp[j][j]:
                dp[j][j] = cost_two
        fj = inf
        for i in range(j + 1):
            cur = rs[i] if rs[i] > lj - 1 else lj - 1
            v = dp[i][j] + (rj - cur)
            if v < fj:
                fj = v
        finish[j] = fj
        if fj + 2 * (n - rj) < ans:
            ans = fj + 2 * (n - rj)

        suf = [inf] * (j + 2)
        for i in range(j, -1, -1):
            suf[i] = dp[i][j] if dp[i][j] < suf[i + 1] else suf[i + 1]
        ptr = 0
        pref_gap = inf
        for k in range(j + 1, k_cnt + 1):
            lk = ls[k]
            if lk - 1 > rj:
                break
            while ptr <= j and rs[ptr] < lk - 1:
                cur_val = rs[ptr] if rs[ptr] > lj - 1 else lj - 1
                g = dp[ptr][j] - cur_val
                if g < pref_gap:
                    pref_gap = g
                ptr += 1
            best_tr = pref_gap + lk - 1
            if suf[ptr] < best_tr:
                best_tr = suf[ptr]
            if best_tr + 1 < dp[j][k]:
                dp[j][k] = best_tr + 1
    sys.stdout.write(f"{ans}\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 10**9)
    m = r.Int(0, 600)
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
        pack(10, [(1, 5), (3, 8), (6, 10)]),
        pack(10, [(1, 4), (4, 7), (7, 10)]),
        pack(12, [(1, 3), (5, 7), (9, 12)]),
        pack(50, [(l, min(50, l + Between(random, 3, 12))) for l in [Between(random, 1, 50) for _ in range(30)]]),
        pack(1000, [(i, i + 100) for i in range(1, 501)]),
        pack(10**9, [(1, 400_000_000), (200_000_000, 700_000_000), (500_000_000, 10**9)]),
        pack(10**6, [(l, min(10**6, l + Between(random, 1000, 20_000))) for l in [Between(random, 1, 10**6) for _ in range(300)]]),
        pack(15, [(1, 10), (2, 11), (3, 12), (4, 15)]),
    ]
