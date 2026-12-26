s = input().strip()
k = len(s)

shorter = 2 ** k - 2
same_len = 0
for ch in s:
    bit = 1 if ch == "7" else 0
    same_len = same_len * 2 + bit

print(shorter + same_len + 1)
