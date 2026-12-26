def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    n = r.Int(1, 5_000)
    r.Int(1, 1_000_000_000)
    for i in range(n):
        ci = r.Int(2, 1_000_000_000)
        r.Int(1, ci - 1)
        if i > 0:
            r.Int(1, i)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def star_shape(n: int) -> list[int]:
        return [min(v, 1) - 1 for v in range(n)]

    def chain_with_leaves(n: int) -> list[int]:
        m = (n + 1) // 2
        return [v - 1 if v < m else v - m for v in range(n)]

    def make_case(parent: list[int], b: int, max_c: int) -> str:
        n = len(parent)
        parts = [f"{n} {b}\n"]
        for i in range(n):
            ci = Between(random, 2, max_c)
            di = Between(random, 1, ci - 1)
            if i == 0:
                parts.append(f"{ci} {di}\n")
            else:
                parts.append(f"{ci} {di} {parent[i] + 1}\n")
        return "".join(parts)

    return [
        "1 1\n2 1\n",
        "1 1\n5 2\n",
        "6 16\n10 9\n10 5 1\n12 2 1\n20 18 3\n10 2 3\n2 1 5\n",
        "5 10\n3 1\n3 1 1\n3 1 2\n3 1 3\n3 1 4\n",
        make_case(star_shape(6), 25, 20),
        make_case(path_shape(8), 30, 15),
        make_case(random_shape(15), 100, 30),
        make_case(random_shape(40), 500, 50),
        make_case(star_shape(80), 2000, 100),
        make_case(chain_with_leaves(150), 5000, 200),
        make_case(random_shape(350), 1_000_000_000, 1_000_000_000),
    ]


if __name__ == "__main__":
    import sys


    def solve() -> None:
        data = list(map(int, sys.stdin.read().split()))
        n, b = data[0], data[1]
        inf = b + 1
        c = [0] * n
        d = [0] * n
        parent = [-1] * n
        pos = 2
        for i in range(n):
            c[i] = data[pos]
            d[i] = data[pos + 1]
            pos += 2
            if i > 0:
                parent[i] = data[pos] - 1
                pos += 1

        dp0 = [[0, c[i] if c[i] < inf else inf] for i in range(n)]
        dp1 = [[inf, c[i] - d[i] if c[i] - d[i] < inf else inf] for i in range(n)]

        for v in range(n - 1, 0, -1):
            p = parent[v]
            p0, p1 = dp0[p], dp1[p]
            v0, v1 = dp0[v], dp1[v]
            sz_p = len(p0) - 1
            sz_v = len(v0) - 1
            best_v = [a if a < x else x for a, x in zip(v0, v1)]
            n0 = [inf] * (sz_p + sz_v + 1)
            n1 = [inf] * (sz_p + sz_v + 1)
            for a in range(sz_p + 1):
                cost0 = p0[a]
                if cost0 <= b:
                    for k in range(sz_v + 1):
                        if v0[k] <= b and cost0 + v0[k] < n0[a + k]:
                            n0[a + k] = cost0 + v0[k]
                cost1 = p1[a]
                if cost1 <= b:
                    for k in range(sz_v + 1):
                        if best_v[k] <= b and cost1 + best_v[k] < n1[a + k]:
                            n1[a + k] = cost1 + best_v[k]
            dp0[p], dp1[p] = n0, n1
            dp0[v] = dp1[v] = []

        ans = 0
        for k in range(n, -1, -1):
            if dp0[0][k] <= b or dp1[0][k] <= b:
                ans = k
                break
        print(ans)


    solve()
