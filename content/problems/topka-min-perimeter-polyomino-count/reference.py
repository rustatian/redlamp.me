import math
import sys


def main() -> None:
    data = sys.stdin.read().split()
    t = int(data[0])
    mod = int(data[1])
    ns = [int(data[2 + i]) for i in range(t)]
    s_mins: list[int] = []
    d_max = 0
    for n in ns:
        h = math.isqrt(n)
        if h * h == n:
            sm = 2 * h
        elif h * (h + 1) >= n:
            sm = 2 * h + 1
        else:
            sm = 2 * h + 2
        s_mins.append(sm)
        a_mid = sm // 2
        d = a_mid * (sm - a_mid) - n
        if d > d_max:
            d_max = d

    p4 = [0] * (d_max + 1)
    p4[0] = 1
    for _ in range(4):
        for part in range(1, d_max + 1):
            for s in range(part, d_max + 1):
                p4[s] = (p4[s] + p4[s - part]) % mod

    out: list[str] = []
    for n, sm in zip(ns, s_mins):
        ans = 0
        a = sm // 2
        while a >= 1:
            b = sm - a
            d = a * b - n
            if d < 0:
                break
            ways = p4[d]
            ans = (ans + (ways if a == b else 2 * ways)) % mod
            a -= 1
        out.append(str(ans))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    r.Int(2, 1_000_000_009)
    for _ in range(t):
        r.Int(1, 400_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(mod: int, ns: list[int]) -> str:
        return Lines([f"{len(ns)} {mod}"] + [str(n) for n in ns])

    return [
        pack(1_000_000_007, [3, 6, 7, 8, 9, 10, 11, 12]),
        pack(998_244_353, [k * k for k in range(1, 50)]),
        pack(1_000_000_007, [k * k + 1 for k in range(1, 50)]),
        pack(1_000_000_007, [k * (k + 1) for k in range(1, 50)]),
        pack(1_000_000_007, [400_000, 399_999, 399_425, 399_424]),
        pack(1_000_000_009, [Between(random, 1, 400_000) for _ in range(2000)]),
        pack(998_244_353, list(range(1, 500))),
        pack(1_000_000_007, [399_000 + i for i in range(1000)]),
        pack(100_000_007, [Between(random, 100_000, 400_000) for _ in range(3000)]),
        pack(1_000_000_007, [631 * 632 - 1, 631 * 631 + 1, 630 * 631 + 1]),
    ]
