import sys

MOD = 10**9 + 7


def wrap(inner: list[int] | None) -> list[int]:
    if inner is None:
        return [0, 1, 1, 1, 0, 0, 1, 0, 0]
    res = [0] * 9
    for cl, cr in ((0, 1), (0, 2), (1, 0), (2, 0)):
        total = 0
        for left_c in range(3):
            if cl and left_c == cl:
                continue
            base = left_c * 3
            for right_c in range(3):
                if cr and right_c == cr:
                    continue
                total += inner[base + right_c]
        res[cl * 3 + cr] = total % MOD
    return res


def merge(a: list[int], b: list[int]) -> list[int]:
    res = [0] * 9
    for l1 in range(3):
        a0 = a[l1 * 3]
        a1 = a[l1 * 3 + 1]
        a2 = a[l1 * 3 + 2]
        for r2 in range(3):
            b0 = b[r2]
            b1 = b[3 + r2]
            b2 = b[6 + r2]
            res[l1 * 3 + r2] = (
                a0 * (b0 + b1 + b2) + a1 * (b0 + b2) + a2 * (b0 + b1)
            ) % MOD
    return res


def solve() -> None:
    s = sys.stdin.read().strip()
    stack: list[list[int] | None] = [None]
    for ch in s:
        if ch == "(":
            stack.append(None)
        else:
            block = wrap(stack.pop())
            prev = stack[-1]
            stack[-1] = block if prev is None else merge(prev, block)
    print(sum(stack[0]) % MOD)


solve()
