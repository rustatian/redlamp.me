s = input()
n = len(s)
best = ""
for mask in range(1, 1 << n):
    letters = []
    for i in range(n):
        if mask & (1 << i):
            letters.append(s[i])
    candidate = "".join(letters)
    if candidate == candidate[::-1] and candidate > best:
        best = candidate
print(best)
