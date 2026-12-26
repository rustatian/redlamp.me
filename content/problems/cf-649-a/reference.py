n = int(input())
a = list(map(int, input().split()))

best_r = 0
cnt = 0

for x in a:
    p = x & (-x)

    if p > best_r:
        best_r = p
        cnt = 1
    elif p == best_r:
        cnt += 1

print(best_r, cnt)
