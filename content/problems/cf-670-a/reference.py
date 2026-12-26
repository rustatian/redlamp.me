n = int(input())
weeks, rest = divmod(n, 7)
base = 2 * weeks
low = base + max(0, rest - 5)
high = base + min(rest, 2)
print(low, high)
