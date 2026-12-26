n = int(input())
used = [False] * (n + 2)

for x in map(int, input().split()):
    if 1 <= x <= n + 1:
        used[x] = True

for ans in range(1, n + 2):
    if not used[ans]:
        print(ans)
        break
