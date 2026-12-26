import sys

data = list(map(int, sys.stdin.read().split()))
n = data[0]
a = [0] + data[1 : 1 + n]
b = [0] + data[1 + n : 1 + 2 * n]
adj = [[] for _ in range(n + 1)]
idx = 1 + 2 * n
for _ in range(n - 1):
    u = data[idx]
    v = data[idx + 1]
    idx += 2
    adj[u].append(v)
    adj[v].append(u)

parent = [0] * (n + 1)
order = [1]
parent[1] = -1
for u in order:
    for v in adj[u]:
        if v != parent[u]:
            parent[v] = u
            order.append(v)

NEG_INF = -(10**18)
dp = [None] * (n + 1)
for u in reversed(order):
    if b[u] == 1:
        dp[u] = [0]
        for v in adj[u]:
            if v != parent[u]:
                dp[v] = None
        continue
    cur = [0, a[u]]
    for v in adj[u]:
        if v == parent[u]:
            continue
        child = dp[v]
        dp[v] = None
        nxt = [NEG_INF] * (len(cur) + len(child) - 1)
        for i, vu in enumerate(cur):
            if vu == NEG_INF:
                continue
            for j, vv in enumerate(child):
                if vv == NEG_INF:
                    continue
                cand = vu + vv
                if cand > nxt[i + j]:
                    nxt[i + j] = cand
        cur = nxt
    step = b[u]
    for k in range(step, len(cur), step):
        cur[k] = NEG_INF
    dp[u] = cur

print(max(dp[1]))
