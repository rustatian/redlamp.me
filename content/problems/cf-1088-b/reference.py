import sys

read = sys.stdin.readline
n, k = map(int, read().split())
a = sorted(map(int, read().split()))

prev = 0
out = []
for x in a:
    if x > prev:
        out.append(str(x - prev))
        prev = x
        if len(out) == k:
            break

while len(out) < k:
    out.append("0")

print("\n".join(out))
