import sys

n = int(sys.stdin.read().strip())
print("YES" if (n & (n - 1)) == 0 else "NO")
