import sys


def solve():
    it = iter(sys.stdin.read().split())
    q_str = next(it, None)
    if q_str is None:
        return
    q = int(q_str)
    out = []

    for _ in range(q):
        n = int(next(it))
        p = [0] + [int(next(it)) for _ in range(n)]
        parent = list(range(n + 1))
        size = [1] * (n + 1)

        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        for i in range(1, n + 1):
            ra = find(i)
            rb = find(p[i])
            if ra != rb:
                if size[ra] < size[rb]:
                    ra, rb = rb, ra
                parent[rb] = ra
                size[ra] += size[rb]

        res = [str(size[find(i)]) for i in range(1, n + 1)]
        out.append(" ".join(res))

    sys.stdout.write("\n".join(out) + "\n")


solve()
