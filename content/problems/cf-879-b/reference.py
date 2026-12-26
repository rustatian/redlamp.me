import sys


def solve() -> None:
    nums = list(map(int, sys.stdin.read().split()))
    n, k = nums[0], nums[1]
    a = nums[2:]

    cur = a[0]
    wins = 0
    for i in range(1, n):
        if cur > a[i]:
            wins += 1
        else:
            cur = a[i]
            wins = 1
        if wins == k:
            break

    print(cur)


if __name__ == "__main__":
    solve()
