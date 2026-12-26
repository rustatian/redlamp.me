a, b, c = map(int, input().split())
pairs = min(a, b)
other = min(max(a, b), pairs + 1)
length = 2 * c + pairs + other
print(length)
