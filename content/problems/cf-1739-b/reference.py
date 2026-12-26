t = int(input())
for _ in range(t):
    n = int(input())
    d = list(map(int, input().split()))

    a = [d[0]]
    ambiguous = False
    for i in range(1, n):
        if d[i] > 0 and a[-1] - d[i] >= 0:
            ambiguous = True
            break
        a.append(a[-1] + d[i])

    if ambiguous:
        print(-1)
    else:
        print(*a)
