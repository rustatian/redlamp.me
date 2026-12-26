import sys

read = sys.stdin.readline
n = int(read())
for _ in range(n):
    a, b = map(int, read().split())
    if a < b:
        a, b = b, a
    total = 0
    while b:
        q, r = divmod(a, b)
        total += q
        a, b = b, r
    print(total)
