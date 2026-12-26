import sys

data = sys.stdin.buffer.read().split()
n = int(data[0])
cnt = [0] * (2 * n + 1)

for x in data[1:n + 1]:
    cnt[int(x)] += 1

coins = 0
for v in range(1, 2 * n):
    if cnt[v] > 1:
        extra = cnt[v] - 1
        coins += extra
        cnt[v + 1] += extra
        cnt[v] = 1

print(coins)
