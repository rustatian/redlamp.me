cards = list(map(int, input().split()))
best = 0
for value in cards:
    copies = cards.count(value)
    if copies >= 2:
        saved = value * min(copies, 3)
        best = max(best, saved)
print(sum(cards) - best)
