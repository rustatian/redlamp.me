n = int(input())
factors = [0] * (n + 1)
for p in range(2, n + 1):
    if factors[p] == 0:
        for multiple in range(p, n + 1, p):
            factors[multiple] += 1
answer = factors.count(2)
print(answer)
