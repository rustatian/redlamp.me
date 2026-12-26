import sys


def solve() -> None:
    n = int(sys.stdin.read())
    # Telescoping sum of k * (k + 1) for k = 2..n - 1
    print((n * (n * n - 1) - 6) // 3)


if __name__ == "__main__":
    solve()
