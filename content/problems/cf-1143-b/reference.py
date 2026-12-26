def digit_product(x):
    res = 1
    while x > 0:
        res *= x % 10
        x //= 10
    return res


n = int(input())
ans = digit_product(n)
p = 10
while p <= n:
    cand = (n // p) * p - 1
    ans = max(ans, digit_product(cand))
    p *= 10

print(ans)
