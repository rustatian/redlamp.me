import sys


def main():
    data = list(map(int, sys.stdin.read().split()))
    n, m = data[0], data[1]
    a = data[2 : 2 + n]
    queries = data[2 + n : 2 + n + m]

    max_val = max(a)
    used = [False] * (max_val + 1)
    dp = [0] * (n + 1)

    for i in range(n - 1, -1, -1):
        val = a[i]
        if used[val]:
            dp[i] = dp[i + 1]
        else:
            used[val] = True
            dp[i] = dp[i + 1] + 1

    out = [str(dp[l - 1]) for l in queries]
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
