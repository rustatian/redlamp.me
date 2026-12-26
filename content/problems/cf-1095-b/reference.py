import sys

n = int(sys.stdin.readline())
words = sys.stdin.readline().split()
values = map(int, words)
low, high = sorted((next(values), next(values)))
low2, high2 = high, low
for x in values:
    if x < low:
        low2, low = low, x
    elif x < low2:
        low2 = x
    if x > high:
        high2, high = high, x
    elif x > high2:
        high2 = x
print(min(high - low2, high2 - low))
