import sys


def main() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    # TODO: построй phi линейным решетом, собери Prefix Sum и ответь на запросы (N, d).


if __name__ == "__main__":
    main()
