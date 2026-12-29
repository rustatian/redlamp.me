import sys


def solve() -> None:
    data = sys.stdin.buffer.read().split()
    n = int(data[0])
    x = int(data[1])

    if (n & x) != x:
        print(-1)
        return
    if n == x:
        print(n)
        return

    hi = (n ^ x).bit_length() - 1
    m = (n & ~((1 << (hi + 1)) - 1)) + (1 << (hi + 1))
    k = (n ^ m).bit_length()
    if (n & ~((1 << k) - 1)) == x:
        print(m)
    else:
        print(-1)


solve()
