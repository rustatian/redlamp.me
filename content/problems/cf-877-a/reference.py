s = input().strip()
names = ["Danil", "Olya", "Slava", "Ann", "Nikita"]

total = 0
for name in names:
    total += s.count(name)

print("YES" if total == 1 else "NO")
