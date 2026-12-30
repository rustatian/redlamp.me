import sys


def main() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    # TODO: для каждого запроса (a, r, k, p) выведи сумму прогрессии по модулю p.


if __name__ == "__main__":
    main()
