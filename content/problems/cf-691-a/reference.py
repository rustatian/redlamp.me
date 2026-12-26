import sys

data = list(map(int, sys.stdin.read().split()))
n = data[0]
a = data[1:1 + n]

fastened = sum(a)
if n == 1:
    print("YES" if fastened == 1 else "NO")
else:
    print("YES" if fastened == n - 1 else "NO")
