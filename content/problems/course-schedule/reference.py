class Solution:
    def canFinish(self, numCourses: int, prerequisites: list[list[int]]) -> bool:
        adj: list[list[int]] = [[] for _ in range(numCourses)]
        for course, prereq in prerequisites:
            adj[prereq].append(course)

        color = [0] * numCourses
        for start in range(numCourses):
            if color[start] != 0:
                continue
            color[start] = 1
            stack = [(start, 0)]
            while stack:
                v, idx = stack[-1]
                if idx < len(adj[v]):
                    stack[-1] = (v, idx + 1)
                    u = adj[v][idx]
                    if color[u] == 1:
                        return False
                    if color[u] == 0:
                        color[u] = 1
                        stack.append((u, 0))
                else:
                    color[v] = 2
                    stack.pop()

        return True


def validate(raw_input: str) -> None:
    from constraints import Int, Need, Pairs, parse_call_args

    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 1, 2000)
    pairs = Pairs(args[1], 0, 5000, 0, n - 1)
    Need(len(set(pairs)) == len(pairs))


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

    # Chain of 2000 courses (no cycle; tests recursion depth!).
    long_chain = [[i, i - 1] for i in range(1, 2000)]
    # Chain of 2000 courses closed into one cycle.
    long_cycle = long_chain + [[0, 1999]]
    # Max DAG with 2000 courses and 5000 edges.
    max_dag = rand_dag(2000, 5000)
    # Same max DAG plus one back-edge creating a hidden cycle.
    max_dag_with_cycle = rand_dag(2000, 4999)
    # Force a cycle between last two nodes if not already conflicting.
    edge_set = {(a, b) for a, b in max_dag_with_cycle}
    for a, b in max_dag_with_cycle:
        if (b, a) not in edge_set:
            max_dag_with_cycle.append([b, a])
            break
    Shuffle(random, max_dag_with_cycle)

    # Disconnected graph: clean DAG on 0..1994 and a 5-cycle on 1995..1999.
    hidden_tail_cycle = rand_dag(1995, 3000) + [
        [1996, 1995], [1997, 1996], [1998, 1997], [1999, 1998], [1995, 1999]
    ]
    Shuffle(random, hidden_tail_cycle)

    # Dense diamond chain (catches naive 2-state seen DFS!).
    diamond_edges: list[list[int]] = []
    for k in range(0, 198, 3):
        diamond_edges.extend([
            [k + 1, k], [k + 2, k], [k + 3, k + 1], [k + 3, k + 2]
        ])

    cases = [
        [1, []],
        [1, [[0, 0]]],
        [5, []],
        [4, [[1, 0], [2, 1], [3, 2], [1, 3]]],
        [200, diamond_edges],
        [50, rand_dag(50, 120)],
        [120, rand_dag(120, 400)],
        [2000, long_chain],
        [2000, long_cycle],
        [2000, max_dag],
        [2000, max_dag_with_cycle],
        [2000, hidden_tail_cycle],
    ]
    return Calls(cases)
