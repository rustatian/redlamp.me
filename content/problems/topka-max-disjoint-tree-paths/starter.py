import sys


def main() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    # TODO: найди максимум непересекающихся по вершинам путей через HLD, Euler Tour и BIT.


if __name__ == "__main__":
    main()
