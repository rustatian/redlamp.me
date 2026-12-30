import sys


def main() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    # TODO: построй b[i] = P[i] - x * i и посчитай строгие инверсии через Merge Sort.


if __name__ == "__main__":
    main()
