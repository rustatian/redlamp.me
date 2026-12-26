import sys

read = sys.stdin.readline
n = int(read())
best = 100
total = 0
for day in range(n):
    amount, price = map(int, read().split())
    best = min(best, price)
    total += amount * best
print(total)
