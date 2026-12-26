import sys


def solve() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    n = int(data[0])
    border = "x" * (n + 2)
    padded = [border] + ["x" + row + "x" for row in data[1:1 + n]] + [border]
    dirs = ((-1, 0), (1, 0), (0, -1), (0, 1))

    for r in range(1, n + 1):
        for c in range(1, n + 1):
            cnt = 0
            for dr, dc in dirs:
                if padded[r + dr][c + dc] == "o":
                    cnt += 1
            if cnt % 2 != 0:
                print("NO")
                return

    print("YES")


if __name__ == "__main__":
    solve()
