a, b = map(int, input().split())

if a == b:
    print(0, 6, 0)
else:
    total = a + b
    left = (total - 1) // 2
    right = 6 - total // 2
    ties = 6 - left - right
    if a < b:
        print(left, ties, right)
    else:
        print(right, ties, left)
