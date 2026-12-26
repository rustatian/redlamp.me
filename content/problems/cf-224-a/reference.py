import math

s1, s2, s3 = map(int, input().split())
v = math.isqrt(s1 * s2 * s3)
a = v // s2
b = v // s3
c = v // s1
print(4 * (a + b + c))
