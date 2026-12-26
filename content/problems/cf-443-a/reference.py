line = input()
seen = set()
for ch in line:
    if ch.isalpha():
        seen.add(ch)
print(len(seen))
