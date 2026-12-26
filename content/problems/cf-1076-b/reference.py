import sys


def solve() -> None:
    n = int(sys.stdin.read())

    if n % 2 == 0:
        print(n // 2)
        return

    d = 3
    while d * d <= n:
        if n % d == 0:
            print(1 + (n - d) // 2)
            return
        d += 2

    # No odd divisor up to sqrt(n), so n itself is prime
    print(1)


if __name__ == "__main__":
    solve()
