import sys


def solve() -> None:
    a, b, c, x, y, z = map(int, sys.stdin.read().split())

    extra = 0
    need = 0

    for have, want in ((a, x), (b, y), (c, z)):
        if have >= want:
            extra += (have - want) // 2
        else:
            need += want - have

    print("Yes" if extra >= need else "No")


if __name__ == "__main__":
    solve()
