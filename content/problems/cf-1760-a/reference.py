import sys

readline = sys.stdin.readline
t = int(readline())
answers = []
for _ in range(t):
    a, b, c = map(int, readline().split())
    if b < a < c or c < a < b:
        middle = a
    elif a < b < c or c < b < a:
        middle = b
    else:
        middle = c
    answers.append(str(middle))
print("\n".join(answers))
