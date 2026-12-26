class Solution:
    def minimumFuelCost(self, roads: list[list[int]], seats: int) -> int:
        n = len(roads) + 1
        neighbors = [[] for _ in range(n)]
        for a, b in roads:
            neighbors[a].append(b)
            neighbors[b].append(a)

        degree = [len(row) for row in neighbors]
        leaves = [v for v in range(1, n) if degree[v] == 1]
        people = [1] * n
        fuel = 0
        while leaves:
            city = leaves.pop()
            degree[city] = 0
            for neighbor in neighbors[city]:
                if degree[neighbor] == 0:
                    continue
                fuel += (people[city] + seats - 1) // seats
                people[neighbor] += people[city]
                degree[neighbor] -= 1
                if neighbor != 0 and degree[neighbor] == 1:
                    leaves.append(neighbor)
                break
        return fuel


def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    raw_roads = args[0]
    Need(isinstance(raw_roads, (list, tuple)) and len(raw_roads) < 100_000)
    n = len(raw_roads) + 1
    roads = EdgePairs(raw_roads, n - 1, 0, n - 1)
    Int(args[1], 1, 100_000)
    CheckTree(n, roads, 0)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def star_shape(n: int) -> list[int]:
        return [min(v, 1) - 1 for v in range(n)]

    def chain_with_leaves(n: int) -> list[int]:
        m = (n + 1) // 2
        return [v - 1 if v < m else v - m for v in range(n)]

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def capital(parent: list[int]) -> list[list[int]]:
        return tree(parent, 0, True)

    medium = []
    for _ in range(4):
        n = Between(random, 10, 5000)
        medium.append([tree(random_shape(n), 0, False), Between(random, 1, n)])

    return Calls([
        [[], Between(random, 1, 100000)],
        [[[1, 0]], 1],
        [capital(star_shape(10)), 1],
        [capital(star_shape(10)), 100000],
        [capital(path_shape(10)), 1],
        *medium,
        [capital(path_shape(50000)), 1],
        [tree(random_shape(50000), 0, False), Between(random, 1, 100000)],
        [capital(chain_with_leaves(50000)), 2],
    ])
