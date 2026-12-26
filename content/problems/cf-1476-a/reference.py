import sys


def solve(n, k):
    lo = 1
    hi = k
    while lo < hi:
        mid = (lo + hi) // 2
        # Largest multiple of k not exceeding n * mid
        if (n * mid // k) * k >= n:
            hi = mid
        else:
            lo = mid + 1
    return lo


def main():
    t = int(sys.stdin.readline())
    for _ in range(t):
        n, k = map(int, sys.stdin.readline().split())
        print(solve(n, k))


if __name__ == "__main__":
    main()
