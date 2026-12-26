import math
import sys

n = int(sys.stdin.read())
ans = 0
u = 2

while u * u < n:
    v = 1 if u % 2 == 0 else 2
    while v < u and u * u + v * v <= n:
        if math.gcd(u, v) == 1:
            ans += n // (u * u + v * v)
        v += 2
    u += 1

print(ans)
