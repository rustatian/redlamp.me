n = int(input())
a = list(map(int, input().split()))

a.sort()
max_cnt = 1
cur_cnt = 1
for i in range(1, n):
    if a[i] == a[i - 1]:
        cur_cnt += 1
        if cur_cnt > max_cnt:
            max_cnt = cur_cnt
    else:
        cur_cnt = 1

if max_cnt <= (n + 1) // 2:
    print("YES")
else:
    print("NO")
