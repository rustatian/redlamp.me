import sys


def solve() -> None:
    data = sys.stdin.buffer.read().split()
    n = int(data[0])
    a = list(map(int, data[1 : n + 1]))

    # Считаем спады: пары, где следующий элемент строго меньше предыдущего
    drops = 0
    pos = -1
    for i in range(n - 1):
        if a[i] > a[i + 1]:
            drops += 1
            pos = i

    if drops == 0:
        print(0)
    elif drops == 1 and a[n - 1] <= a[0]:
        print(n - 1 - pos)
    else:
        print(-1)


if __name__ == "__main__":
    solve()
