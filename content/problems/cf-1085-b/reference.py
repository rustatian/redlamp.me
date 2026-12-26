n, k = map(int, input().split())
best_r = 1
d = 1
while d * d <= n:
    if n % d == 0:
        if d < k and d > best_r:
            best_r = d
        other = n // d
        if other < k and other > best_r:
            best_r = other
    d += 1
print((n // best_r) * k + best_r)
