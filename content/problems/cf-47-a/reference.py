n = int(input())
row = 0
total = 0
while total < n:
    row += 1
    total += row
print("YES" if total == n else "NO")
