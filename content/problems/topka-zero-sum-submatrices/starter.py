import sys


def main() -> None:
    data = sys.stdin.read().split()
    h = int(data[0])
    w = int(data[1])
    target = int(data[2])
    # TODO: сожми столбцы (c1, c2) в row_sum и посчитай отрезки с суммой target через dict seen.
    pass


if __name__ == "__main__":
    main()
