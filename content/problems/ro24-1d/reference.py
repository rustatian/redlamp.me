import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n = data[0]
    m = data[1]
    segs = [(data[2 + 2 * i], data[3 + 2 * i]) for i in range(m)]
    segs.sort(key=lambda x: (x[0], -x[1]))

    filtered: list[tuple[int, int]] = []
    max_r = 0
    for l_val, r_val in segs:
        if r_val > max_r:
            filtered.append((l_val, r_val))
            max_r = r_val

    k_cnt = len(filtered)
    ls = [0] + [seg[0] for seg in filtered]
    rs = [0] + [seg[1] for seg in filtered]

    inf = 10**18
    dp = [[inf] * (k_cnt + 1) for _ in range(k_cnt + 1)]
    finish = [inf] * (k_cnt + 1)
    finish[0] = 0

    ans = 2 * n
    prev_ptr = 0
    best_disj_base = 0

    for j in range(1, k_cnt + 1):
        lj1 = ls[j] - 1
        rj = rs[j]
        while prev_ptr < j and rs[prev_ptr] <= lj1:
            cand = finish[prev_ptr] - 2 * rs[prev_ptr]
            if cand < best_disj_base:
                best_disj_base = cand
            prev_ptr += 1

        disj = best_disj_base + 2 * lj1 + 1
        if disj < dp[0][j]:
            dp[0][j] = disj

        min_before = inf
        for i in range(j):
            if dp[i][j] < min_before:
                min_before = dp[i][j]
        if min_before + 1 < dp[j][j]:
            dp[j][j] = min_before + 1

        cur_vals = [rs[i] if rs[i] > lj1 else lj1 for i in range(j + 1)]
        row_finish = inf
        pref = [inf] * (j + 1)
        suff = [inf] * (j + 2)
        mn_p = inf
        for i in range(j + 1):
            v = dp[i][j]
            cur = cur_vals[i]
            if v < inf:
                c_fin = v + (rj - cur)
                if c_fin < row_finish:
                    row_finish = c_fin
                pv = v - cur
                if pv < mn_p:
                    mn_p = pv
            pref[i] = mn_p

        finish[j] = row_finish
        tail = row_finish + 2 * (n - rj)
        if tail < ans:
            ans = tail

        mn_s = inf
        for i in range(j, -1, -1):
            v = dp[i][j]
            if v < mn_s:
                mn_s = v
            suff[i] = mn_s

        ptr = 0
        dp_j = dp[j]
        for k in range(j + 1, k_cnt + 1):
            lk1 = ls[k] - 1
            if lk1 > rj:
                break
            while ptr <= j and cur_vals[ptr] <= lk1:
                ptr += 1
            best_t = inf
            if ptr > 0:
                c1 = pref[ptr - 1] + lk1 + 1
                if c1 < best_t:
                    best_t = c1
            if ptr <= j:
                c2 = suff[ptr] + 1
                if c2 < best_t:
                    best_t = c2
            if best_t < dp_j[k]:
                dp_j[k] = best_t

    print(ans)


solve()
