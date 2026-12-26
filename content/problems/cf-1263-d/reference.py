import sys


def solve() -> None:
    tokens = sys.stdin.buffer.read().split()
    n = int(tokens[0])

    parent = list(range(26))
    size = [1] * 26
    seen = [False] * 26

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for i in range(1, n + 1):
        letters = set(tokens[i])
        first = -1
        for code in letters:
            c = code - 97
            seen[c] = True
            if first == -1:
                first = c
            else:
                ra = find(first)
                rb = find(c)
                if ra != rb:
                    if size[ra] < size[rb]:
                        ra, rb = rb, ra
                    parent[rb] = ra
                    size[ra] += size[rb]
                    first = ra

    components = 0
    for c in range(26):
        if seen[c] and find(c) == c:
            components += 1
    print(components)


solve()
