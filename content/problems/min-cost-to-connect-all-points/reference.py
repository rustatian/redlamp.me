class Solution:
    def minCostConnectPoints(self, points: list[list[int]]) -> int:
        n = len(points)
        if n <= 1:
            return 0

        edges: list[tuple[int, int, int]] = []
        for i in range(n):
            xi, yi = points[i]
            for j in range(i + 1, n):
                xj, yj = points[j]
                edges.append((abs(xi - xj) + abs(yi - yj), i, j))

        edges.sort()

        parent = list(range(n))
        size = [1] * n

        def find(x: int) -> int:
            root = x
            while parent[root] != root:
                root = parent[root]
            while parent[x] != root:
                nxt = parent[x]
                parent[x] = root
                x = nxt
            return root

        total = 0
        used = 0
        for w, u, v in edges:
            ra = find(u)
            rb = find(v)
            if ra != rb:
                if size[ra] < size[rb]:
                    ra, rb = rb, ra
                parent[rb] = ra
                size[ra] += size[rb]
                total += w
                used += 1
                if used == n - 1:
                    return total

        return total


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    points = args[0]
    Need(isinstance(points, (list, tuple)) and 1 <= len(points) <= 1000)
    seen: set[tuple[int, int]] = set()
    for pt in points:
        Need(isinstance(pt, (list, tuple)) and len(pt) == 2)
        x = Int(pt[0], -1_000_000, 1_000_000)
        y = Int(pt[1], -1_000_000, 1_000_000)
        Need((x, y) not in seen)
        seen.add((x, y))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def unique_points(n: int, lo: int, hi: int) -> list[list[int]]:
        seen: set[tuple[int, int]] = set()
        out: list[list[int]] = []
        while len(out) < n:
            x = Between(random, lo, hi)
            y = Between(random, lo, hi)
            if (x, y) not in seen:
                seen.add((x, y))
                out.append([x, y])
        return out

    # 20x20 grid (400 points -> 79_800 edges, fast in Python 3.14).
    grid_pts = [[x * 5, y * 5] for x in range(20) for y in range(20)]

    # Collinear points with varied spacing.
    collinear = [[i * 3 - 60, i * 3 - 60] for i in range(40)]

    cases = [
        [[[0, 0]]],
        [[[-1_000_000, -1_000_000], [1_000_000, 1_000_000]]],
        [[[0, 0], [1, 0], [0, 1], [1, 1]]],
        [[[2, -3], [-17, -8], [13, 8], [-17, -15]]],
        [[[7, 3], [1, 5], [2, 11], [4, 4], [7, 1]]],
        [collinear],
        [unique_points(15, -50, 50)],
        [unique_points(40, -1000, 1000)],
        [unique_points(80, -1_000_000, 1_000_000)],
        [unique_points(150, -5000, 5000)],
        [grid_pts],
        [unique_points(350, -1_000_000, 1_000_000)],
    ]
    return Calls(cases)
