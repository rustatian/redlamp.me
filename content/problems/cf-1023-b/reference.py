import sys

n, k = map(int, sys.stdin.readline().split())
left = max(1, k - n)  # наименьшая допустимая цена меньшей игрушки
right = (k - 1) // 2  # наибольшая цена меньшей игрушки, чтобы a < k - a
print(max(0, right - left + 1))
