n = int(input())
a, b = 1, n
for i in range(1, n + 1):
    if n % i == 0:
        j = n // i
        if abs(i - j) < b - a:
            a, b = min(i, j), max(i, j)
print(a, b)
