import sys

read = sys.stdin.readline
t = int(read())
for _ in range(t):
    n = int(read())
    total = n * (n + 1) // 2
    power = 1
    while power <= n:
        total -= 2 * power
        power *= 2
    print(total)
