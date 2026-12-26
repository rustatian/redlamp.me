a, b, c = map(int, input().split())

if a < b:
    a, b = b, a

limit = min(b - 1, c // a)
found = False
for x in range(limit + 1):
    rem = c - a * x
    if rem % b == 0:
        found = True
        break

print("Yes" if found else "No")
