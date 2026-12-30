import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    chars = data[1]
    target = data[2]
    m = len(target)
    adj: list[list[int]] = [[] for _ in range(n)]
    pos = 3
    for _ in range(n - 1):
        u = int(data[pos])
        v = int(data[pos + 1])
        pos += 2
        adj[u].append(v)
        adj[v].append(u)

    parent = [-1] * n
    order = [0]
    for u in order:
        for v in adj[u]:
            if v == parent[u]:
                continue
            parent[v] = u
            order.append(v)

    up = [0] * n
    down = [0] * n
    for u in reversed(order):
        ch = chars[u]
        best_up = 0
        best_down = 0
        for v in adj[u]:
            if v == parent[u]:
                continue
            mid1 = 1 if (best_up < m and ch == target[best_up]) else 0
            if best_up + mid1 + down[v] >= m:
                sys.stdout.write("YES\n")
                return
            mid2 = 1 if (up[v] < m and ch == target[up[v]]) else 0
            if up[v] + mid2 + best_down >= m:
                sys.stdout.write("YES\n")
                return
            if up[v] > best_up:
                best_up = up[v]
            if down[v] > best_down:
                best_down = down[v]
        add_up = 1 if (best_up < m and ch == target[best_up]) else 0
        add_down = 1 if (best_down < m and ch == target[m - 1 - best_down]) else 0
        up[u] = best_up + add_up
        down[u] = best_down + add_down
        if up[u] >= m or down[u] >= m:
            sys.stdout.write("YES\n")
            return
    sys.stdout.write("NO\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import LOWER, Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 30_000)
    r.Word(LOWER, n, n)
    r.Word(LOWER, 1, n)
    p = list(range(n))
    def find(x: int) -> int:
        while p[x] != x:
            p[x] = p[p[x]]
            x = p[x]
        return x
    for _ in range(n - 1):
        u = r.Int(0, n - 1)
        v = r.Int(0, n - 1)
        ru, rv = find(u), find(v)
        Need(ru != rv)
        p[rv] = ru
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)
    alpha = "abcdef"

    def pack(s: str, t: str, edges: list[tuple[int, int]]) -> str:
        lines = [str(len(s)), s, t]
        lines.extend(f"{u} {v}" for u, v in edges)
        return Lines(lines)

    return [
        pack("z", "z", []),
        pack("ab", "ba", [(0, 1)]),
        pack("abc", "ac", [(0, 1), (1, 2)]),
        pack("abxdc", "abc", [(0, 1), (1, 2), (1, 3), (3, 4)]),
        pack("abxc", "cba", [(0, 1), (1, 2), (1, 3)]),
        pack("aaab", "aab", [(0, 1), (0, 2), (0, 3)]),
        pack("".join(alpha[Between(random, 0, 3)] for _ in range(80)), "abcdab", [(Between(random, 0, i - 1), i) for i in range(1, 80)]),
        pack("a" * 10_000, "a" * 10_000, [(i, i + 1) for i in range(9999)]),
        pack("a" * 9999 + "b", "a" * 5000 + "b" + "a" * 4999, [(i, i + 1) for i in range(9999)]),
        pack("ab" * 5000, "ba" * 4999, [(i, i + 1) for i in range(9999)]),
        pack("".join(alpha[Between(random, 0, 5)] for _ in range(10_000)), "abcdef", [(0, i) for i in range(1, 10_000)]),
    ]
