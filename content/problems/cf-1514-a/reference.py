from math import isqrt

t = int(input())
for _ in range(t):
    n = int(input())
    parts = input().split()
    answer = "NO"
    for part in parts:
        x = int(part)
        r = isqrt(x)
        if r * r != x:
            answer = "YES"
            break
    print(answer)
