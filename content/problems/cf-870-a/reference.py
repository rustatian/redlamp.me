n, m = map(int, input().split())
first = list(map(int, input().split()))
second = list(map(int, input().split()))

best = 100
for a in first:
    for b in second:
        if a == b:
            candidate = a
        else:
            candidate = min(10 * a + b, 10 * b + a)
        best = min(best, candidate)
print(best)
