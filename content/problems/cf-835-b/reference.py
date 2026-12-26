k = int(input())
n = input().strip()

cnt = [0] * 10
cur_sum = 0
for ch in n:
    d = int(ch)
    cnt[d] += 1
    cur_sum += d

need = k - cur_sum
changes = 0
for d in range(9):
    if need <= 0:
        break
    gain = 9 - d
    take = min(cnt[d], (need + gain - 1) // gain)
    changes += take
    need -= take * gain

print(changes)
