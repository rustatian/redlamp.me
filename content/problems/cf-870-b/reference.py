import sys


def solve():
    data = sys.stdin.buffer.read().split()
    if not data:
        return
    n = int(data[0])
    k = int(data[1])
    a = [int(x) for x in data[2 : 2 + n]]

    if k == 1:
        print(min(a))
    elif k == 2:
        print(max(a[0], a[-1]))
    else:
        print(max(a))


if __name__ == "__main__":
    solve()
