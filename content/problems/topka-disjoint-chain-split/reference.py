import sys


def main() -> None:
    data = sys.stdin.read().split()
    t = int(data[0])
    pos_idx = 1
    out: list[str] = []
    for _ in range(t):
        n = int(data[pos_idx])
        m = int(data[pos_idx + 1])
        pos_idx += 2
        a = data[pos_idx : pos_idx + n]
        pos_idx += n
        b = data[pos_idx : pos_idx + m]
        pos_idx += m

        role = [0] * (m + 1)
        for j, val in enumerate(b):
            role[int(val)] = j
        cnt = [0] * m
        ok = True
        for val in a:
            x = role[int(val)]
            if x == 0 or cnt[x - 1] > cnt[x]:
                cnt[x] += 1
            else:
                ok = False
        if ok and n % m == 0 and cnt[0] == cnt[m - 1]:
            out.append(f"YES {n // m}")
        else:
            out.append(f"NO {cnt[m - 1]}")
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 1000)
    total_n = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        m = r.Int(1, n)
        total_n += n
        Need(total_n <= 200_000)
        for _ in range(n):
            r.Int(1, m)
        seen = bytearray(m + 1)
        for _ in range(m):
            v = r.Int(1, m)
            Need(seen[v] == 0)
            seen[v] = 1
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(tests: list[tuple[list[int], list[int]]]) -> str:
        lines = [str(len(tests))]
        for a, b in tests:
            lines.append(f"{len(a)} {len(b)}")
            lines.append(" ".join(str(x) for x in a))
            lines.append(" ".join(str(x) for x in b))
        return Lines(lines)

    def make_valid(copies: int, m: int) -> tuple[list[int], list[int]]:
        b = list(range(1, m + 1))
        for i in range(m - 1, 0, -1):
            j = Between(random, 0, i)
            b[i], b[j] = b[j], b[i]
        ptrs = [0] * copies
        a: list[int] = []
        avail = list(range(copies))
        while avail:
            idx = Between(random, 0, len(avail) - 1)
            c = avail[idx]
            a.append(b[ptrs[c]])
            ptrs[c] += 1
            if ptrs[c] == m:
                avail[idx] = avail[-1]
                avail.pop()
        return a, b

    return [
        pack([([1], [1])]),
        pack([([1, 1], [1, 2]), ([2, 1], [1, 2]), ([1, 2], [1, 2])]),
        pack([make_valid(5, 4), ([2, 1, 2, 1], [1, 2])]),
        pack([([3, 2, 1] * 3, [3, 2, 1])]),
        pack([([1] * 10, [1])]),
        pack([([1, 2, 3, 1, 2], [1, 2, 3])]),
        pack([([Between(random, 1, 4) for _ in range(40)], [4, 2, 1, 3]) for _ in range(5)]),
        pack([make_valid(100, 10)]),
        pack([([1] * 50_000 + [2] * 50_000, [1, 2])]),
        pack([([1, 2] * 100_000, [1, 2])]),
        pack([make_valid(1000, 50)]),
        pack([([2] * 100_000 + [1] * 100_000, [1, 2])]),
    ]
