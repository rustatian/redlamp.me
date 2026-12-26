n, m = map(int, input().split())

if m % n != 0:
    print(-1)
else:
    q = m // n
    moves = 0

    while q % 2 == 0:
        q //= 2
        moves += 1

    while q % 3 == 0:
        q //= 3
        moves += 1

    if q == 1:
        print(moves)
    else:
        print(-1)
