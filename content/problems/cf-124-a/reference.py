n, a, b = map(int, input().split())

# Minimum valid 1-based position from both conditions
left = max(a + 1, n - b)

# Every position in [left, n] is valid
ans = n - left + 1
print(ans)
