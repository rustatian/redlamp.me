import sys


def solve() -> None:
    n = int(sys.stdin.read())
    print(1 if n % 2 == 1 else 2)


if __name__ == "__main__":
    solve()
