import sys

read = sys.stdin.readline
t = int(read())
answers = []
for _ in range(t):
    n = int(read())
    values = iter(read().split())
    a = [""] * n
    for even in range(0, n, 2):
        a[even] = next(values)
    for odd in reversed(range(1, n, 2)):
        a[odd] = next(values)
    answers.append(" ".join(a))

print("\n".join(answers))
