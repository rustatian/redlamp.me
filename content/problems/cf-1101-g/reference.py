def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 200_000)):
        r.Int(0, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Join, List, Mulberry32

    random = Mulberry32(seed)
    out = [
        "1\n0\n",
        "1\n1000000000\n",
        "2\n5 5\n",
        "4\n1 2 4 8\n",
        "5\n0 0 0 0 0\n",
    ]
    for n, lim in (
        (10, 15),
        (50, 63),
        (400, 1023),
        (2000, 1_000_000),
        (10_000, 1_000_000_000),
        (25_000, 1_000_000_000),
    ):
        out.append(f"{n}\n{Join(List(random, n, 0, lim))}\n")
    return out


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
