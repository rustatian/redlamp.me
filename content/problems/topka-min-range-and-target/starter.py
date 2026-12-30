import sys


def main() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    # TODO: для каждой пары (n, x) найди минимальное m >= n с range_and(n, m) == x или -1.


if __name__ == "__main__":
    main()
