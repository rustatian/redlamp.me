s = input().strip()
pos = s.find("0")
if pos == -1:
    print(s[:-1])
else:
    print(s[:pos] + s[pos + 1:])
