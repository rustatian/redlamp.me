import sys


def solve() -> None:
    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    pos = 1
    out: list[str] = []
    for _ in range(t):
        n = int(data[pos])
        k = int(data[pos + 1])
        pos += 2
        groups = [[int(x) for x in data[pos : pos + n]]]
        pos += n
        ans = 0
        for bit in range(19, -1, -1):
            mask = 1 << bit
            next_groups: list[list[int]] = []
            for group in groups:
                g0 = [x for x in group if not (x & mask)]
                if len(g0) >= k:
                    next_groups.append(g0)
                if len(group) - len(g0) >= k:
                    next_groups.append([x for x in group if x & mask])
            if next_groups:
                groups = next_groups
            else:
                ans |= mask
        out.append(str(ans))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
