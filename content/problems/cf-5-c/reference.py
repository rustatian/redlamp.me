import sys


def solve() -> None:
    s = sys.stdin.buffer.read().strip()
    open_code = ord("(")
    stack = [-1]
    push = stack.append
    pop = stack.pop
    best = 0
    cnt = 1

    for i, ch in enumerate(s):
        if ch == open_code:
            push(i)
        else:
            pop()
            if not stack:
                push(i)
            else:
                cur = i - stack[-1]
                if cur > best:
                    best = cur
                    cnt = 1
                elif cur == best:
                    cnt += 1

    print(best, cnt)


solve()
