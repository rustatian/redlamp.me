import sys

s = sys.stdin.read().strip()
n = len(s)
ans = 0
prev = -1

for pos in range(n - 3):
    if s[pos : pos + 4] == "bear":
        ans += (pos - prev) * (n - pos - 3)
        prev = pos

print(ans)
