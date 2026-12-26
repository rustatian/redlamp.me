import sys

n = int(sys.stdin.readline())
tokens = sys.stdin.readline().split()
total = 0
smallest_odd = None
for token in tokens:
    value = int(token)
    total += value
    if value % 2 == 1 and (smallest_odd is None or value < smallest_odd):
        smallest_odd = value

if total % 2 == 1:
    total -= smallest_odd
print(total)
