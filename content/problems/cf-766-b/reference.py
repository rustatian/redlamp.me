n = int(input())
a = list(map(int, input().split()))

# Упорядочиваем длины по неубыванию (Sorting)
a.sort()

found = False
for i in range(n - 2):
    # Проверяем сумму двух меньших сторон против большей стороны
    if a[i] + a[i + 1] > a[i + 2]:
        found = True
        break

print("YES" if found else "NO")
