import sys

data = list(map(int, sys.stdin.read().split()))
n = data[0]
a = data[1 : 1 + n]
x = data[1 + n]

basis = [0] * 24
rank = 0
for val in a:
    cur = val
    for bit in range(23, -1, -1):
        if not ((cur >> bit) & 1):
            continue
        if basis[bit] == 0:
            basis[bit] = cur
            rank += 1
            break
        cur ^= basis[bit]

rem = x
possible = True
for bit in range(23, -1, -1):
    if (rem >> bit) & 1:
        if basis[bit] == 0:
            possible = False
            break
        rem ^= basis[bit]

print((1 << (n - rank)) if possible else 0)
