a, b, c = map(int, input().split())

d = b - a
if c == 0:
    print("YES" if d == 0 else "NO")
elif d % c == 0 and d // c >= 0:
    print("YES")
else:
    print("NO")
