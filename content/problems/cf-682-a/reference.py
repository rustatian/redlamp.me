import sys


def count_remainders(limit):
    q, rem = divmod(limit, 5)
    # Base Array of counts for remainders 0..4
    cnt = [q] * 5
    for r in range(1, rem + 1):
        cnt[r] += 1
    return cnt


def solve():
    n, m = map(int, sys.stdin.read().split())
    cnt_x = count_remainders(n)
    cnt_y = count_remainders(m)

    ans = 0
    for r in range(5):
        s = (5 - r) % 5
        ans += cnt_x[r] * cnt_y[s]

    print(ans)


if __name__ == "__main__":
    solve()
