import sys

MOD = 10**9 + 7


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    a = [int(x) for x in data[1 : 1 + n]]
    # TODO: найди left (снимая >) и right (снимая >=) монотонным Stack и сложи вклады по модулю MOD.
    pass


if __name__ == "__main__":
    main()
