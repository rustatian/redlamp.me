import sys


def build_phi(limit: int) -> list[int]:
    if limit < 1:
        return [0]
    phi = [0] * (limit + 1)
    phi[1] = 1
    primes: list[int] = []
    for i in range(2, limit + 1):
        if phi[i] == 0:
            phi[i] = i - 1
            primes.append(i)
        for p in primes:
            x = i * p
            if x > limit:
                break
            if i % p == 0:
                phi[x] = phi[i] * p
                break
            phi[x] = phi[i] * (p - 1)
    return phi


def main() -> None:
    data = sys.stdin.read().split()
    q = int(data[0])
    ns = [0] * q
    ds = [0] * q
    limit = 0
    pos = 1
    for i in range(q):
        n = int(data[pos])
        d = int(data[pos + 1])
        pos += 2
        ns[i] = n
        ds[i] = d
        if n > limit:
            limit = n

    phi = build_phi(limit)
    pref = [0] * (limit + 1)
    for i in range(1, limit + 1):
        pref[i] = pref[i - 1] + phi[i]

    out = [str(pref[ns[i] // ds[i]]) for i in range(q)]
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    q = r.Int(1, 100_000)
    for _ in range(q):
        n = r.Int(1, 300_000)
        d = r.Int(1, 300_000)
        Need(d <= n)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(pairs: list[tuple[int, int]]) -> str:
        return Lines([str(len(pairs))] + [f"{n} {d}" for n, d in pairs])

    all_small = [(n, d) for n in range(1, 16) for d in range(1, n + 1)]
    edges = [
        (300_000, 1),
        (300_000, 2),
        (300_000, 3),
        (300_000, 150_000),
        (300_000, 150_001),
        (300_000, 300_000),
        (299_999, 1),
    ]
    rand_mid = [(n := Between(random, 1, 5000), Between(random, 1, n)) for _ in range(1000)]
    rand_max = [(n := Between(random, 1, 300_000), Between(random, 1, n)) for _ in range(100_000)]
    same_d = [(300_000, Between(random, 1, 300_000)) for _ in range(20_000)]
    return [
        pack([(1, 1)]),
        pack([(2, 1), (2, 2)]),
        pack(all_small),
        pack(edges),
        pack([(i, 1) for i in range(1, 1001)]),
        pack([(1000, i) for i in range(1, 1001)]),
        pack(rand_mid),
        pack(same_d),
        pack([(300_000, 1)] * 1000),
        pack(rand_max),
    ]
