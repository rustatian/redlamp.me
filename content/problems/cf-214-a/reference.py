n, m = map(int, input().split())
answer = 0
a = 0
while a * a <= n:
    b = n - a * a
    if a + b * b == m:
        answer += 1
    a += 1

print(answer)
