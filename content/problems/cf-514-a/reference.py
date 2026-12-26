s = input().strip()
res = []

for i, ch in enumerate(s):
    digit = int(ch)
    if digit >= 5 and not (i == 0 and digit == 9):
        res.append(str(9 - digit))
    else:
        res.append(ch)

print("".join(res))
