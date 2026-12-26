import sys

read = sys.stdin.buffer.readline
n = int(read())
total = sum(map(int, read().split()))
capacity = list(map(int, read().split()))
capacity.sort(reverse=True)
space = capacity[0] + capacity[1]
print("YES" if total <= space else "NO")
