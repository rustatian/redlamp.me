s = input().strip()
seen_one = False
zeros_after = 0

for ch in s:
    if ch == "1":
        seen_one = True
    elif seen_one:
        zeros_after += 1

if zeros_after >= 6:
    print("yes")
else:
    print("no")
