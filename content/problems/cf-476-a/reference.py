n, m = map(int, input().split())
min_k = (n + 1) // 2
k = ((min_k + m - 1) // m) * m
if k <= n:
    print(k)
else:
    print(-1)
