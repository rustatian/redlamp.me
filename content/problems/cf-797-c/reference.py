import sys


def solve() -> None:
    s = sys.stdin.read().strip()
    n = len(s)
    suf_min = ["{"] * (n + 1)
    for i in range(n - 1, -1, -1):
        c = s[i]
        suf_min[i] = c if c < suf_min[i + 1] else suf_min[i + 1]

    stack: list[str] = []
    out: list[str] = []
    push = stack.append
    pop = stack.pop
    emit = out.append

    for i, c in enumerate(s):
        push(c)
        bound = suf_min[i + 1]
        while stack and stack[-1] <= bound:
            emit(pop())

    sys.stdout.write("".join(out) + "\n")


solve()
