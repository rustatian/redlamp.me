def solve(n, k):
    if k == 0 or k == n:
        return 0, 0
    return 1, min(n - k, 2 * k)


n, k = map(int, input().split())
ans_min, ans_max = solve(n, k)
print(ans_min, ans_max)
