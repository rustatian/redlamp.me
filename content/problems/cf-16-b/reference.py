remaining, m = map(int, input().split())
boxes = [0] * 11
for _ in range(m):
    amount, matches = map(int, input().split())
    boxes[matches] += amount

total = 0
for matches in range(10, 0, -1):
    take = min(remaining, boxes[matches])
    total += take * matches
    remaining -= take
    if remaining == 0:
        break
print(total)
