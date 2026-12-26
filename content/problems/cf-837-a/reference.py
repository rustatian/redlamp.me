n = int(input())
text = input()
current = 0
best = 0
for ch in text:
    if ch == " ":
        current = 0
    elif ch.isupper():
        current += 1
    best = max(best, current)
print(best)
