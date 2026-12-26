import sys


def fits(cut, a, b):
    if a == b:
        return cut % 2 == 0
    return cut == a + b


read = sys.stdin.readline
t = int(read())
answers = []
for _ in range(t):
    x, y, z = map(int, read().split())
    possible = fits(x, y, z) or fits(y, z, x) or fits(z, x, y)
    answers.append("YES" if possible else "NO")
print("\n".join(answers))
