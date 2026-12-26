def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    n = r.Int(1, 17)
    m = r.Int(1, 100_000)
    size = 1 << n
    max_val = (1 << 30) - 1
    for _ in range(size):
        r.Int(0, max_val)
    for _ in range(m):
        r.Int(1, size)
        r.Int(0, max_val)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32
    random = Mulberry32(seed)
    max_val = (1 << 30) - 1
    out = [
        "1 2\n0 0\n1 5\n2 3\n",
        "1 2\n1073741823 0\n1 0\n2 1073741823\n",
        "3 3\n1 2 3 4 5 6 7 8\n1 8\n8 1\n4 15\n",
        "2 3\n7 7 7 7\n2 0\n4 0\n1 0\n",
    ]
    for n, m in ((4, 30), (6, 100), (8, 300), (10, 800), (12, 2000), (13, 4000)):
        size = 1 << n
        parts = [f"{n} {m}\n{Join(List(random, size, 0, max_val))}\n"]
        parts.extend(f"{Between(random, 1, size)} {Between(random, 0, max_val)}\n" for _ in range(m))
        out.append("".join(parts))
    return out


if __name__ == "__main__":
    import sys


    def solve() -> None:
        data = list(map(int, sys.stdin.read().split()))
        n, m = data[0], data[1]
        size = 1 << n
        tree = [0] * (2 * size)
        for i in range(size):
            tree[size + i] = data[2 + i]

        do_or = True
        level = size >> 1
        while level > 0:
            if do_or:
                for i in range(level, 2 * level):
                    tree[i] = tree[2 * i] | tree[2 * i + 1]
            else:
                for i in range(level, 2 * level):
                    tree[i] = tree[2 * i] ^ tree[2 * i + 1]
            do_or = not do_or
            level >>= 1

        pos = 2 + size
        out = []
        for _ in range(m):
            p = data[pos]
            b = data[pos + 1]
            pos += 2
            idx = p - 1 + size
            tree[idx] = b
            or_step = True
            idx >>= 1
            while idx > 0:
                if or_step:
                    tree[idx] = tree[2 * idx] | tree[2 * idx + 1]
                else:
                    tree[idx] = tree[2 * idx] ^ tree[2 * idx + 1]
                or_step = not or_step
                idx >>= 1
            out.append(str(tree[1]))
        sys.stdout.write("\n".join(out) + "\n")


    solve()
