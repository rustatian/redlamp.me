def solve():
    a = list(map(int, input().split()))
    total = sum(a)

    if total % 2 != 0:
        print("NO")
        return

    target = total // 2
    for j in range(1, 6):
        for k in range(j + 1, 6):
            if a[0] + a[j] + a[k] == target:
                print("YES")
                return

    print("NO")


solve()
