import sys

read = sys.stdin.readline
t = int(read())
answers = []
for _ in range(t):
    x = int(read())
    rest = x & (x - 1)
    if x == 1:
        y = 3
    elif rest == 0:
        y = x + 1
    else:
        y = x - rest
    answers.append(str(y))
print("\n".join(answers))
