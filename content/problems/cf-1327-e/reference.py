import sys


def solve() -> None:
    mod = 998244353
    n = int(sys.stdin.buffer.read())

    pow10 = [1] * (n + 1)
    for i in range(1, n + 1):
        pow10[i] = pow10[i - 1] * 10 % mod

    out = [""] * n
    for length in range(1, n):
        rem = n - length
        # Two boundary placements: start or end of the string.
        ways = 2 * 10 * 9 * pow10[rem - 1]
        if rem >= 2:
            # Internal placements: rem - 1 choices, two different neighbors.
            ways += (rem - 1) * 10 * 81 * pow10[rem - 2]
        out[length - 1] = str(ways % mod)
    out[n - 1] = "10"
    print(" ".join(out))


solve()
