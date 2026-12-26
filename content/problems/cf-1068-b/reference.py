import sys


def solve() -> None:
    b = int(sys.stdin.read().strip())
    ans = 1
    x = b
    p = 2
    while p * p <= x:
        if x % p == 0:
            cnt = 0
            while x % p == 0:
                x //= p
                cnt += 1
            ans *= cnt + 1
        p += 1
    if x > 1:
        ans *= 2
    print(ans)


if __name__ == "__main__":
    solve()
