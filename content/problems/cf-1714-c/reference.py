import sys
from itertools import combinations

best = [None] * 46
for length in range(1, 10):
    for digits in combinations(range(1, 10), length):
        total = sum(digits)
        if best[total] is None:
            best[total] = "".join(map(str, digits))

read = sys.stdin.readline
t = int(read())
for _ in range(t):
    s = int(read())
    print(best[s])
