n, k = map(int, input().split())
s = input()
counts = [0] * 26
for color in s:
    index = ord(color) - ord("a")
    counts[index] += 1

largest = max(counts)
print("YES" if largest <= k else "NO")
