import sys


def solve() -> None:
    mod = 10**9 + 7
    parts = sys.stdin.buffer.read().split()
    s = parts[1].decode()

    ways = 1
    a = 0
    ab = 0
    abc = 0
    for ch in s:
        if ch == "a":
            a = (a + ways) % mod
        elif ch == "b":
            ab = (ab + a) % mod
        elif ch == "c":
            abc = (abc + ab) % mod
        else:
            # Update in reverse order to reuse the previous values.
            abc = (3 * abc + ab) % mod
            ab = (3 * ab + a) % mod
            a = (3 * a + ways) % mod
            ways = 3 * ways % mod

    print(abc)


solve()
