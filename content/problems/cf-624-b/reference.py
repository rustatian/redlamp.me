n = int(input())
a = list(map(int, input().split()))

used = set()
ans = 0
for x in a:
    while x > 0 and x in used:
        x -= 1
    if x > 0:
        used.add(x)
        ans += x

print(ans)
