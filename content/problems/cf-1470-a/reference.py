import sys

data = list(map(int, sys.stdin.buffer.read().split()))
t = data[0]
idx = 1
out = []

for _ in range(t):
    n = data[idx]
    m = data[idx + 1]
    idx += 2
    k = sorted(data[idx:idx + n], reverse=True)
    idx += n
    c = data[idx:idx + m]
    idx += m

    pref_c = [0] * (m + 1)
    for j in range(m):
        pref_c[j + 1] = pref_c[j] + c[j]

    pref_ck = [0] * (n + 1)
    for i in range(n):
        pref_ck[i + 1] = pref_ck[i] + c[k[i] - 1]

    ans = pref_ck[n]
    limit = min(n, m)
    for p in range(1, limit + 1):
        # Другу с индексом p - 1 нужен допустимый подарок с индексом p - 1, значит k[p - 1] >= p
        if k[p - 1] < p:
            break
        cost = pref_c[p] + (pref_ck[n] - pref_ck[p])
        if cost < ans:
            ans = cost
    out.append(str(ans))

sys.stdout.write("\n".join(out) + "\n")
