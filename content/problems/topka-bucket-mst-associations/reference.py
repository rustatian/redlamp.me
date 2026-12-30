class Solution:
    def minGroupConnectCost(self, n: int, groups: list[list[int]]) -> int:
        if n == 1:
            return 0
        parent = list(range(n))
        size = [1] * n
        total = 0
        merges = 0
        for p, grp in enumerate(groups, start=1):
            if len(grp) < 2:
                continue
            anchor = grp[0]
            for i in range(1, len(grp)):
                ra, rb = anchor, grp[i]
                while parent[ra] != ra:
                    parent[ra] = parent[parent[ra]]
                    ra = parent[ra]
                while parent[rb] != rb:
                    parent[rb] = parent[parent[rb]]
                    rb = parent[rb]
                if ra != rb:
                    if size[ra] < size[rb]:
                        ra, rb = rb, ra
                    parent[rb] = ra
                    size[ra] += size[rb]
                    total += p
                    merges += 1
                    if merges == n - 1:
                        return total
        return -1


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 1, 50_000)
    groups = args[1]
    Need(isinstance(groups, (list, tuple)) and len(groups) <= 50_000)
    total = 0
    for grp in groups:
        Need(isinstance(grp, (list, tuple)))
        total += len(grp)
        Need(total <= 100_000)
        for v in grp:
            Int(v, 0, n - 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    return Calls([
        [1, []],
        [2, []],
        [2, [[0], [1]]],
        [4, [[1, 3], [0, 1, 2], [2, 3]]],
        [5, [[0, 1, 2, 3, 4]]],
        [5, [[], [], [0, 1], [1, 2, 3], [3, 4]]],
        [20, [[Between(random, 0, 19) for _ in range(5)] for _ in range(10)]],
        [50_000, [list(range(50_000))]],
        [5000, [[i, i + 1] for i in range(4999)]],
        [1000, [[Between(random, 0, 999) for _ in range(20)] for _ in range(200)]],
    ])
