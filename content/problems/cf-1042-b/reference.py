import sys


def solve() -> None:
    line = sys.stdin.readline()
    if not line:
        return
    n = int(line)
    inf = 10**9
    dp = [inf] * 8
    dp[0] = 0

    for _ in range(n):
        cost_str, vitamins = sys.stdin.readline().split()
        cost = int(cost_str)
        mask = 0
        for ch in vitamins:
            if ch == "A":
                mask |= 1
            elif ch == "B":
                mask |= 2
            else:
                mask |= 4

        for old_mask in range(7, -1, -1):
            if dp[old_mask] == inf:
                continue
            new_mask = old_mask | mask
            if dp[old_mask] + cost < dp[new_mask]:
                dp[new_mask] = dp[old_mask] + cost

    print(-1 if dp[7] == inf else dp[7])


if __name__ == "__main__":
    solve()
