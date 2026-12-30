import sys


def can_split(s: str) -> bool:
    # TODO: проверь оба случая (s2 минимальна и s2 максимальна) за O(|s|).
    pass


def main() -> None:
    data = sys.stdin.read().split()
    q = int(data[0])
    out = ["YES" if can_split(data[i + 1]) else "NO" for i in range(q)]
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
