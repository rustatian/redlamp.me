import sys


def solve() -> None:
    data = list(map(int, sys.stdin.read().split()))
    n, m = data[0], data[1]
    c = [x - 1 for x in data[2 : 2 + n]]
    costs = data[2 + n : 2 + n + m]

    forced = (1 << c[0]) | (1 << c[-1])
    adj = [0] * m
    for i in range(n - 1):
        u, v = c[i], c[i + 1]
        if u == v:
            forced |= 1 << u
        else:
            adj[u] |= 1 << v
            adj[v] |= 1 << u

    base_cost = 0
    rem = []
    for v in range(m):
        if (forced >> v) & 1:
            base_cost += costs[v]
        elif adj[v] & ~forced:
            rem.append(v)

    k = len(rem)
    if k == 0:
        print(base_cost)
        return

    r_adj = [0] * k
    r_cost = [costs[v] for v in rem]
    idx_map = {v: i for i, v in enumerate(rem)}
    for i, u in enumerate(rem):
        mask = adj[u] & ~forced
        nm = 0
        while mask:
            lsb = mask & -mask
            v = lsb.bit_length() - 1
            nm |= 1 << idx_map[v]
            mask ^= lsb
        r_adj[i] = nm

    total_rem_cost = sum(r_cost)
    left_n = k // 2
    right_n = k - left_n
    left_full = (1 << left_n) - 1

    dp = [0] * (1 << left_n)
    for mask in range(1, 1 << left_n):
        lsb = mask & -mask
        v = lsb.bit_length() - 1
        without_v = mask ^ lsb
        a = dp[without_v]
        b = r_cost[v] + dp[without_v & ~r_adj[v]]
        dp[mask] = a if a >= b else b

    adj_r_to_l = [r_adj[left_n + i] & left_full for i in range(right_n)]
    adj_r_to_r = [r_adj[left_n + i] >> left_n for i in range(right_n)]
    cost_r = [r_cost[left_n + i] for i in range(right_n)]

    best = dp[left_full]
    stack = [(0, (1 << right_n) - 1, left_full)]
    while stack:
        val, avail, allowed_l = stack.pop()
        tot = val + dp[allowed_l]
        if tot > best:
            best = tot
        while avail:
            lsb = avail & -avail
            i = lsb.bit_length() - 1
            avail ^= lsb
            stack.append((val + cost_r[i], avail & ~adj_r_to_r[i], allowed_l & ~adj_r_to_l[i]))

    print(base_cost + total_rem_cost - best)


solve()
