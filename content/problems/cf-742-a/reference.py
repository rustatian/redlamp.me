n = int(input())
res = 1
base = 1378 % 10

while n > 0:
    if n % 2 == 1:
        res = (res * base) % 10
    base = (base * base) % 10
    n //= 2

print(res)
