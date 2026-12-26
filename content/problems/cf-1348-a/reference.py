import sys

read = sys.stdin.readline
t = int(read())
answers = []
for _ in range(t):
    n = int(read())
    half = n // 2
    difference = (1 << (half + 1)) - 2
    answers.append(str(difference))

print("\n".join(answers))
