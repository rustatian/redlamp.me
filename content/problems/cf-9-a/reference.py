from math import gcd

y, w = map(int, input().split())
threshold = max(y, w)
wins = 6 - threshold + 1
divisor = gcd(wins, 6)
print(f"{wins // divisor}/{6 // divisor}")
