n = int(input())
lengths = list(map(int, input().split()))

max_len = 1000
cnt = [0] * (max_len + 1)
for x in lengths:
    cnt[x] += 1

towers = 0
max_height = 0
for count in cnt:
    if count > 0:
        towers += 1
        max_height = max(max_height, count)

print(max_height, towers)
