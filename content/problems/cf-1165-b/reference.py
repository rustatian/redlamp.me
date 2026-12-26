import sys


def solve() -> None:
    data = sys.stdin.buffer.read().split()
    n = int(data[0])
    cnt = [0] * (n + 1)
    for token in data[1 : n + 1]:
        val = int(token)
        if val > n:
            val = n
        cnt[val] += 1

    day = 1
    for x in range(1, n + 1):
        while cnt[x] > 0 and x >= day:
            cnt[x] -= 1
            day += 1

    print(day - 1)


if __name__ == "__main__":
    solve()
