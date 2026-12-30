import sys


def main() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    # TODO: ответь на offline-запросы (v, x) через итеративный Centroid Decomposition и префиксные топ-2 ветви.


if __name__ == "__main__":
    main()
