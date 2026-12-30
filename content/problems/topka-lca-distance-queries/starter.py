import sys


def main() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    # TODO: построй итеративный HLD (или Binary Lifting) и ответь на q запросов расстояния.


if __name__ == "__main__":
    main()
