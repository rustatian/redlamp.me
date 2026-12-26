import sys

n, m, a, b = map(int, sys.stdin.read().split())

only_single = n * a
mixed = (n // m) * b + (n % m) * a
only_special = ((n + m - 1) // m) * b

print(min(only_single, mixed, only_special))
