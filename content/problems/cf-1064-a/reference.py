a, b, c = sorted(map(int, input().split()))
best = (c - a) + (c - b)
for x in range(a, c + 1):
    for y in range(b, c + 1):
        if x + y > c:
            best = min(best, (x - a) + (y - b))
print(best)
