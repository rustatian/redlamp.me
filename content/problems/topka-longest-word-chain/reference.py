import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    children: list[dict[str, int]] = [{}]
    end = bytearray(1)
    for i in range(1, n + 1):
        w = data[i]
        u = 0
        for ch in w:
            nxt = children[u].get(ch)
            if nxt is None:
                nxt = len(children)
                children[u][ch] = nxt
                children.append({})
                end.append(0)
            u = nxt
        end[u] = 1

    depth = [0] * len(children)
    order = [0]
    best_len = 0
    for u in order:
        if depth[u] > best_len:
            best_len = depth[u]
        for v in children[u].values():
            if end[v]:
                depth[v] = depth[u] + 1
                order.append(v)

    if best_len == 0:
        sys.stdout.write("NONE\n")
        return

    can_reach_max = bytearray(len(children))
    for u in reversed(order):
        if depth[u] == best_len:
            can_reach_max[u] = 1
        else:
            for v in children[u].values():
                if can_reach_max[v]:
                    can_reach_max[u] = 1
                    break

    cur = 0
    out: list[str] = []
    for _ in range(best_len):
        for ch in sorted(children[cur]):
            v = children[cur][ch]
            if can_reach_max[v]:
                out.append(ch)
                cur = v
                break
    sys.stdout.write("".join(out) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import LOWER, Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 50_000)
    total = 0
    for _ in range(n):
        w = r.Word(LOWER, 1, 100_000)
        total += len(w)
        Need(total <= 100_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(words: list[str]) -> str:
        return Lines([str(len(words))] + words)

    alpha = "abcdefghijklmnopqrstuvwxyz"
    return [
        pack(["ab", "abc"]),
        pack(["a"]),
        pack(["b", "a", "ba", "aa", "ab"]),
        pack(["a" * i for i in range(1, 200)]),
        pack(["a" * i for i in range(1, 200) if i != 100]),
        pack(["c", "ca", "b", "ba", "bab", "cab"]),
        pack(["w", "wo", "wor", "worl", "world", "worlx", "worla"]),
        pack(["".join(alpha[Between(random, 0, 2)] for _ in range(Between(random, 1, 4))) for _ in range(500)]),
        pack(["z" * i for i in range(1, 300)] + ["a"]),
        pack(["".join(alpha[Between(random, 0, 25)] for _ in range(2)) for _ in range(1000)] + ["z"]),
        pack(["a" * i for i in range(1, 447)]),
        pack(["a" * 10_000, "a", "ab"]),
        pack(["ab"] * 39_999 + ["a"]),
    ]
