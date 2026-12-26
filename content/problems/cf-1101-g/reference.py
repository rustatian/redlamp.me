def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 200_000)):
        r.Int(0, 1_000_000_000)
    r.End()


if __name__ == "__main__":
    import sys


    def solve() -> None:
        data = list(map(int, sys.stdin.read().split()))
        n = data[0]
        basis = [0] * 30
        rank = 0
        pref = 0
        for i in range(1, n + 1):
            pref ^= data[i]
            v = pref
            while v:
                bit = v.bit_length() - 1
                if basis[bit] == 0:
                    basis[bit] = v
                    rank += 1
                    break
                v ^= basis[bit]
        print(-1 if pref == 0 else rank)


    solve()
