y, k, n = map(int, input().split())

s = (y // k + 1) * k
ans = []
while s <= n:
    ans.append(str(s - y))
    s += k

if ans:
    print(" ".join(ans))
else:
    print(-1)
