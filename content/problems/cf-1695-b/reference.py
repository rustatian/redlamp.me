import sys


def solve():
    t_line = sys.stdin.readline().strip()
    if not t_line:
        return
    t = int(t_line)

    for _ in range(t):
        n = int(sys.stdin.readline())
        a = list(map(int, sys.stdin.readline().split()))

        if n % 2 == 1:
            print("Mike")
            continue

        min_idx = 0
        for i in range(1, n):
            if a[i] < a[min_idx]:
                min_idx = i

        if min_idx % 2 == 0:
            print("Joe")
        else:
            print("Mike")


if __name__ == "__main__":
    solve()
