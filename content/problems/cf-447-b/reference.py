s = input().strip()
k = int(input())
weights = list(map(int, input().split()))

max_w = max(weights)
total = 0

for i, ch in enumerate(s, start=1):
    total += weights[ord(ch) - ord('a')] * i

n = len(s)
total += max_w * (2 * n + k + 1) * k // 2

print(total)
