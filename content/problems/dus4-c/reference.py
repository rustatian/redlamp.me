import sys

lines = sys.stdin.read().splitlines()
n = int(lines[0])
s0 = 0
s1 = 0
for i in range(n):
    row = list(map(int, lines[i + 1].split()))
    even_sum = sum(row[0::2])
    odd_sum = sum(row[1::2])
    if i % 2 == 0:
        s0 += even_sum
        s1 += odd_sum
    else:
        s0 += odd_sum
        s1 += even_sum
print(max(s0, s1))
