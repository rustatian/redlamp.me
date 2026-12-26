a, b = map(int, input().split())

# Проверяем, что отрезок непуст и разность количеств не больше 1
if a + b > 0 and abs(a - b) <= 1:
    print("YES")
else:
    print("NO")
