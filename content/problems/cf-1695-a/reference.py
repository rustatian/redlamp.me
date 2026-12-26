import sys

read = sys.stdin.readline


def minimum_area(n, m):
    best = None
    for r in range(1, n + 1):
        row = list(map(int, read().split()))
        for c, value in enumerate(row, 1):
            if best is None or value > best:
                best = value
                i, j = r, c

    h = max(i, n - i + 1)
    w = max(j, m - j + 1)
    return h * w


t = int(read())
answers = []
for _ in range(t):
    n, m = map(int, read().split())
    answers.append(str(minimum_area(n, m)))
print("\n".join(answers))
