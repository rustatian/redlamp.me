import sys


def main() -> None:
    data = sys.stdin.read().split()
    a = int(data[0])
    p = int(data[1])
    s = data[2]
    # TODO: посчитай col_cost для каждого столбца и найди минимум суммы окна ширины p через Sliding Window.
    pass


if __name__ == "__main__":
    main()
