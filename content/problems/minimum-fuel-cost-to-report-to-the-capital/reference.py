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
