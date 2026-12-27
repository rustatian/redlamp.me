from collections import deque


class Solution:
    def findOrder(self, numCourses: int, prerequisites: list[list[int]]) -> list[int]:
        adj: list[list[int]] = [[] for _ in range(numCourses)]
        indeg = [0] * numCourses
        for course, prereq in prerequisites:
            adj[prereq].append(course)
            indeg[course] += 1

        q = deque(v for v in range(numCourses) if indeg[v] == 0)
        order: list[int] = []
        while q:
            v = q.popleft()
            order.append(v)
            for u in adj[v]:
                indeg[u] -= 1
                if indeg[u] == 0:
                    q.append(u)

        return order if len(order) == numCourses else []


def validate(raw_input: str) -> None:
    from constraints import Int, Need, Pairs, parse_call_args

    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 1, 2000)
    max_edges = n * (n - 1)
    pairs = Pairs(args[1], 0, max_edges, 0, n - 1)
    seen: set[tuple[int, int]] = set()
    for a, b in pairs:
        Need(a != b)
        Need((a, b) not in seen)
        seen.add((a, b))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, Shuffle

    random = Mulberry32(seed)

    def rand_dag(n: int, edge_count: int) -> list[list[int]]:
        order = list(range(n))
        Shuffle(random, order)
        edges: set[tuple[int, int]] = set()
        for i in range(n - 1):
            if len(edges) >= edge_count:
                break
            edges.add((order[i + 1], order[i]))
        tries = 0
        while len(edges) < edge_count and tries < edge_count * 6:
            tries += 1
            i = Between(random, 0, n - 2)
            j = Between(random, i + 1, n - 1)
            edges.add((order[j], order[i]))
        out = [[a, b] for a, b in sorted(edges)]
        Shuffle(random, out)
        return out

    rev_chain = [[i - 1, i] for i in range(1, 2000)]
    cycle_2000 = [[i, i - 1] for i in range(1, 2000)] + [[0, 1999]]
    max_dag = rand_dag(2000, 8000)
    cyclic_big = rand_dag(2000, 7999)
    seen_big = {(a, b) for a, b in cyclic_big}
    for a, b in cyclic_big:
        if (b, a) not in seen_big:
            cyclic_big.append([b, a])
            break
    Shuffle(random, cyclic_big)

    # Disconnected with isolated courses + chain + small diamond.
    mixed = [[3, 1], [5, 3], [8, 6], [9, 6], [10, 8], [10, 9]]

    cases = [
        [1, []],
        [5, []],
        [2, [[0, 1]]],
        [3, [[0, 1], [1, 2], [2, 0]]],
        [12, mixed],
        [30, rand_dag(30, 80)],
        [100, rand_dag(100, 350)],
        [500, rand_dag(500, 2000)],
        [2000, rev_chain],
        [2000, cycle_2000],
        [2000, max_dag],
        [2000, cyclic_big],
    ]
    return Calls(cases)
