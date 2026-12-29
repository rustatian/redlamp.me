import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    t = data[0]
    queries = data[1:1 + t]
    mx = max(queries)

    h = [0] * (mx + 1)
    low = [0] * (mx + 1)
    primes: list[int] = []
    h[1] = 1

    for i in range(2, mx + 1):
        if low[i] == 0:
            low[i] = i
            primes.append(i)
            h[i] = 1 + i * (i - 1)
        hi = h[i]
        li = low[i]
        for p in primes:
            ip = i * p
            if ip > mx:
                break
            if i % p == 0:
                lp = li * p
                low[ip] = lp
                if lp == ip:
                    h[ip] = hi * p * p - (p - 1)
                else:
                    h[ip] = h[i // li] * h[lp]
                break
            low[ip] = p
            h[ip] = hi * h[p]

    pref = [0] * (mx + 1)
    acc = 0
    for i in range(1, mx + 1):
        acc += (3 * h[i] - 1) >> 1
        pref[i] = acc

    sys.stdout.write("\n".join(str(pref[q]) for q in queries) + "\n")


solve()
