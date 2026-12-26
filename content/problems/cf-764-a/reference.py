from math import lcm

n, m, z = map(int, input().split())
period = lcm(n, m)
print(z // period)
