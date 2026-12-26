def gcd(a, b):
    while b != 0:
        a, b = b, a % b
    return a


n = int(input())
x = list(map(int, input().split()))

g = 0
for val in x:
    g = gcd(g, val)

print(n * g)
