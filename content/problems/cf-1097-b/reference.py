def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 15)):
        r.Int(1, 180)
    r.End()


if __name__ == "__main__":
    import sys

    n = int(sys.stdin.readline())
    a = [int(sys.stdin.readline()) for _ in range(n)]
    # can[r] = True, если после сделанных поворотов стрелка может стоять на r
    can = [False] * 360
    can[0] = True
    for x in a:
        nxt = [False] * 360
        for r in range(360):
            if can[r]:
                nxt[(r + x) % 360] = True
                nxt[(r - x) % 360] = True
        can = nxt
    print("YES" if can[0] else "NO")
