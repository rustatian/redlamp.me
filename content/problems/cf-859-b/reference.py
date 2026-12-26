import math

n = int(input())
k = math.isqrt(n)
if k * k == n:
    print(4 * k)
elif n <= k * (k + 1):
    print(4 * k + 2)
else:
    print(4 * k + 4)
