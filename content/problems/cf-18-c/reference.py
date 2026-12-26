import sys


def solve():
    data = sys.stdin.buffer.read().split()
    if not data:
        return
    n = int(data[0])
    a = [int(x) for x in data[1:n + 1]]

    total = sum(a)
    if total % 2 != 0:
        print(0)
        return

    target = total // 2
    prefix = 0
    ans = 0
    for i in range(n - 1):
        prefix += a[i]
        if prefix == target:
            ans += 1

    print(ans)


if __name__ == "__main__":
    solve()
