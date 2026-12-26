import sys

n = int(sys.stdin.readline())
numbers = sys.stdin.readline().split()
counts = [0, 0, 0]
for number in numbers:
    counts[int(number) - 1] += 1

print(n - max(counts))
