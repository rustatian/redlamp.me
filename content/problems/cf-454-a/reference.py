n = int(input())
middle = n // 2
for i in range(n):
    gap = abs(i - middle)
    side = "*" * gap
    core = "D" * (n - 2 * gap)
    print(side, core, side, sep="")
