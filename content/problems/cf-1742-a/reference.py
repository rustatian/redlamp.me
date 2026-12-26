import sys

read = sys.stdin.readline
t = int(read())
answers = []
for _ in range(t):
    a, b, c = map(int, read().split())
    largest = max(a, b, c)
    rest = a + b + c - largest
    answers.append("YES" if rest == largest else "NO")

print("\n".join(answers))
