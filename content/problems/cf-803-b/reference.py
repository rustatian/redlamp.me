import sys


def solve() -> None:
    data = sys.stdin.buffer.read().split()
    if not data:
        return
    n = int(data[0])
    a = [int(x) for x in data[1 : n + 1]]

    zeros = [i for i in range(n) if a[i] == 0]
    ans = [0] * n
    p = 0

    for i in range(n):
        while p < len(zeros) and zeros[p] < i:
            p += 1
        best = n
        if p < len(zeros):
            best = zeros[p] - i
        if p > 0 and i - zeros[p - 1] < best:
            best = i - zeros[p - 1]
        ans[i] = best

    print(*ans)


if __name__ == "__main__":
    solve()
