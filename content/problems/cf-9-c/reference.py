s = input().strip()
for i, ch in enumerate(s):
    if ch > "1":
        s = s[:i] + "1" * (len(s) - i)
        break
print(int(s, 2))
