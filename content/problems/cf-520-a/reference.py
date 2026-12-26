input()  # пропускаем число n
text = input()
seen = set()
for ch in text:
    seen.add(ch.lower())
print("YES" if len(seen) == 26 else "NO")
