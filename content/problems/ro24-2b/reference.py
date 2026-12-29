import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n = data[0]
    a = data[1:1 + n]

    left = [-1] * n
    stack = []
    for i in range(n):
        v = a[i]
        while stack and a[stack[-1]] >= v:
            stack.pop()
        if stack:
            left[i] = stack[-1]
        stack.append(i)

    right = [n] * n
    stack.clear()
    for i in range(n - 1, -1, -1):
        v = a[i]
        while stack and a[stack[-1]] >= v:
            stack.pop()
        if stack:
            right[i] = stack[-1]
        stack.append(i)

    ans = [0] * (n + 1)
    for i in range(n):
        span = right[i] - left[i] - 1
        if a[i] > ans[span]:
            ans[span] = a[i]

    for k in range(n - 1, 0, -1):
        if ans[k + 1] > ans[k]:
            ans[k] = ans[k + 1]

    sys.stdout.write(" ".join(map(str, ans[1:])) + "\n")


solve()
