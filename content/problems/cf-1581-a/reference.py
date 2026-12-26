import sys

MOD = 1_000_000_007
readline = sys.stdin.readline
t = int(readline())
answers = []
for _ in range(t):
    n = int(readline())
    answer = n
    for factor in range(2, 2 * n):
        answer = answer * factor % MOD
    answers.append(str(answer))

print("\n".join(answers))
