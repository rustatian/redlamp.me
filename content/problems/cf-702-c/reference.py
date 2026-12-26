import sys

data = list(map(int, sys.stdin.buffer.read().split()))
n = data[0]
m = data[1]
a = data[2:2 + n]
b = data[2 + n:2 + n + m]

j = 0
ans = 0
for city in a:
    # Используем <=, чтобы не застрять на одинаковых координатах вышек
    while j + 1 < m and abs(b[j + 1] - city) <= abs(b[j] - city):
        j += 1
    dist = abs(b[j] - city)
    if dist > ans:
        ans = dist

print(ans)
