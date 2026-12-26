import sys

n, m = map(int, sys.stdin.readline().split())
a = list(map(int, sys.stdin.readline().split()))

pref = [0] * (n + 1)
for i in range(n):
    pref[i + 1] = pref[i] + a[i]

out = []
for b in map(int, sys.stdin.readline().split()):
    left = 1
    right = n
    while left < right:
        mid = (left + right) // 2
        if pref[mid] >= b:
            right = mid
        else:
            left = mid + 1
    f = left
    k = b - pref[f - 1]
    out.append(f"{f} {k}")

sys.stdout.write("\n".join(out) + "\n")
