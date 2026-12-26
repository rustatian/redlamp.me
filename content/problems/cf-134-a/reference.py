import sys

data = sys.stdin.buffer.read().split()
n = int(data[0])
a = [int(x) for x in data[1 : n + 1]]
total = sum(a)

ans = []
for i in range(n):
    if a[i] * n == total:
        ans.append(i + 1)

print(len(ans))
if ans:
    print(*ans)
