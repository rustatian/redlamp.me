import sys


def main() -> None:
    data = sys.stdin.read().split()
    h = int(data[0])
    w = int(data[1])
    target = int(data[2])
    pos = 3
    grid: list[list[int]] = []
    for _ in range(h):
        grid.append([int(x) for x in data[pos : pos + w]])
        pos += w

    ans = 0
    for c1 in range(w):
        row_sum = [0] * h
        for c2 in range(c1, w):
            seen: dict[int, int] = {0: 1}
            pref = 0
            for r in range(h):
                row_sum[r] += grid[r][c2]
                pref += row_sum[r]
                need = pref - target
                if need in seen:
                    ans += seen[need]
                seen[pref] = seen.get(pref, 0) + 1
    sys.stdout.write(f"{ans}\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    h = r.Int(1, 80)
    w = r.Int(1, 80)
    r.Signed(-10**9, 10**9)
    for _ in range(h):
        for _ in range(w):
            r.Signed(-10_000, 10_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(grid: list[list[int]], target: int) -> str:
        return Lines([f"{len(grid)} {len(grid[0])} {target}"] + [" ".join(str(x) for x in row) for row in grid])

    return [
        pack([[0]], 0),
        pack([[5]], 5),
        pack([[5]], 0),
        pack([[0, 0, 0], [0, 0, 0]], 0),
        pack([[1, -1, 1], [-1, 1, -1], [1, -1, 1]], 0),
        pack([[Between(random, -2, 2) for _ in range(10)] for _ in range(10)], 0),
        pack([[Between(random, -2, 2) for _ in range(10)] for _ in range(10)], 3),
        pack([[Between(random, -10_000, 10_000) for _ in range(80)]], 0),
        pack([[Between(random, -10_000, 10_000)] for _ in range(80)], 0),
        pack([[0] * 80 for _ in range(80)], 0),
        pack([[Between(random, -3, 3) for _ in range(80)] for _ in range(80)], 0),
        pack([[Between(random, -10_000, 10_000) for _ in range(60)] for _ in range(60)], 10**9),
    ]
