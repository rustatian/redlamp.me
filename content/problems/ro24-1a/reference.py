import sys


def solve() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    s = data[1]
    if n < 6:
        print(":(")
        return

    cnt = [0, 0, 0, 0]
    for ch in s:
        cnt[ord(ch) - 97] += 1

    order = sorted(range(4), key=lambda i: cnt[i])
    c = [cnt[i] for i in order]

    best_cost = n + 1
    best_d = (0, 1, 2, n - 3)
    for d0 in range(max(0, c[0] - 3), c[0] + 4):
        for d1 in range(max(d0 + 1, c[1] - 3), c[1] + 4):
            for d2 in range(max(d1 + 1, c[2] - 3), c[2] + 4):
                d3 = n - d0 - d1 - d2
                if d3 <= d2:
                    continue
                cost = (
                    (c[0] - d0 if c[0] > d0 else 0)
                    + (c[1] - d1 if c[1] > d1 else 0)
                    + (c[2] - d2 if c[2] > d2 else 0)
                    + (c[3] - d3 if c[3] > d3 else 0)
                )
                if cost < best_cost:
                    best_cost = cost
                    best_d = (d0, d1, d2, d3)

    target = [0, 0, 0, 0]
    for color, want in zip(order, best_d):
        target[color] = want

    excess = [max(0, cnt[i] - target[i]) for i in range(4)]
    deficit = []
    for i in range(4):
        if target[i] > cnt[i]:
            deficit.extend([chr(97 + i)] * (target[i] - cnt[i]))

    res = list(s)
    pos = 0
    for idx, ch in enumerate(res):
        color = ord(ch) - 97
        if excess[color] > 0:
            excess[color] -= 1
            res[idx] = deficit[pos]
            pos += 1

    print("".join(res))


solve()
