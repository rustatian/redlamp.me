import sys


def main() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    # TODO: реализуй Segment Tree с 8 счётчиками цветов и ленивой операцией d[i] &= mask.


if __name__ == "__main__":
    main()
