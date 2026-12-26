n, m, k = map(int, input().split())
armies = [int(input()) for _ in range(m)]
fedor = int(input())

friends = 0
for x in armies:
    diff = x ^ fedor
    cnt = 0
    while diff > 0:
        diff &= diff - 1
        cnt += 1
        if cnt > k:
            break
    if cnt <= k:
        friends += 1

print(friends)
