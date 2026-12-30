import sys


def main() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    # TODO: построй DSU из неудалённых рёбер и пройди удаления справа налево.


if __name__ == "__main__":
    main()
