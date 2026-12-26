def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 15)):
        r.Int(1, 180)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, List, Mulberry32, Repeat

    random = Mulberry32(seed)

    def turns(angles: list[int]) -> str:
        return Lines([str(len(angles)), *(str(a) for a in angles)])

    tests = [
        "1\n1\n",
        "1\n180\n",
        "2\n180\n180\n",
        "2\n90\n90\n",
        "4\n90\n90\n90\n90\n",
        "3\n120\n120\n120\n",
        "2\n1\n179\n",
        *Repeat(6, lambda: turns(List(random, Between(random, 2, 10), 1, 180))),
    ]
    # 15 odd angles always give an odd sum, so the answer is NO after full search.
    odd = [2 * a + 1 for a in List(random, 15, 0, 89)]
    return [*tests, turns(odd), turns(List(random, 15, 1, 180))]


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
