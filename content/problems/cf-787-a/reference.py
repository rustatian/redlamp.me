import math

a, b = map(int, input().split())
c, d = map(int, input().split())

g = math.gcd(a, c)
if (d - b) % g != 0:
    print(-1)
else:
    t = b
    if t < d:
        steps = (d - t + a - 1) // a
        t += steps * a
    while (t - d) % c != 0:
        t += a
    print(t)
