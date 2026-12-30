import sys


def main() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    # TODO: посчитай col_cost для каждого столбца и найди минимум суммы окна ширины p через Sliding Window.


if __name__ == "__main__":
    main()
