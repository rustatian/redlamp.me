from collections import deque


class Solution:
    def eventualSafeNodes(self, graph: list[list[int]]) -> list[int]:
        n = len(graph)
        rev: list[list[int]] = [[] for _ in range(n)]
        outdeg = [len(graph[v]) for v in range(n)]

        for v, nbrs in enumerate(graph):
            for u in nbrs:
                rev[u].append(v)

        q = deque(v for v in range(n) if outdeg[v] == 0)
        safe = [False] * n
        while q:
            v = q.popleft()
            safe[v] = True
            for prev in rev[v]:
                outdeg[prev] -= 1
                if outdeg[prev] == 0:
                    q.append(prev)

        return [v for v in range(n) if safe[v]]


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    graph = args[0]
    Need(isinstance(graph, (list, tuple)) and 1 <= len(graph) <= 10_000)
    n = len(graph)
    total_edges = 0
    for row in graph:
        nbrs = Ints(row, 0, n, 0, n - 1)
        for i in range(1, len(nbrs)):
            Need(nbrs[i - 1] < nbrs[i])
        total_edges += len(nbrs)
    Need(total_edges <= 40_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, Shuffle

    random = Mulberry32(seed)

    def rand_graph(n: int, edges: int, acyclic: bool) -> list[list[int]]:
        adj: list[set[int]] = [set() for _ in range(n)]
        order = list(range(n))
        Shuffle(random, order)
        count = 0
        tries = 0
        while count < edges and tries < edges * 5:
            tries += 1
            if acyclic:
                i = Between(random, 0, n - 2)
                j = Between(random, i + 1, n - 1)
                u, v = order[i], order[j]
            else:
                u = Between(random, 0, n - 1)
                v = Between(random, 0, n - 1)
            if v not in adj[u]:
                adj[u].add(v)
                count += 1
        return [sorted(s) for s in adj]

    # Long chain of 10000 nodes: 0 -> 1 -> ... -> 9999 (all safe!).
    chain_10k = [[i + 1] if i + 1 < 10_000 else [] for i in range(10_000)]

    # Long chain leading into a 2-cycle at the end (none safe!).
    chain_to_cycle = [[i + 1] if i + 1 < 10_000 else [9998] for i in range(10_000)]

    # 10000 nodes: 5000-node DAG + 5000-node mixed with cycles, ~38000 edges.
    mixed_adj: list[set[int]] = [set() for _ in range(10_000)]
    for i in range(4999):
        mixed_adj[i].add(i + 1)
    for i in range(5000, 9999):
        mixed_adj[i].add(i + 1)
    mixed_adj[9999].add(5000)
    # Add edges from first half occasionally into second half to poison some nodes.
    for i in range(0, 5000, 500):
        mixed_adj[i].add(5000 + (i % 100))
    # Add random DAG edges inside 0..4999.
    added = 0
    while added < 15_000:
        a = Between(random, 0, 4998)
        b = Between(random, a + 1, 4999)
        if b not in mixed_adj[a]:
            mixed_adj[a].add(b)
            added += 1
    mixed_10k = [sorted(s) for s in mixed_adj]

    # Max 40000-edge pure DAG on 10000 nodes.
    dag_10k = rand_graph(10_000, 35_000, True)

    cases = [
        [[[]]],
        [[[0]]],
        [[[1], [0]]],
        [[[1, 2], [2], [2]]],
        [rand_graph(15, 25, False)],
        [rand_graph(30, 50, True)],
        [rand_graph(100, 180, False)],
        [rand_graph(500, 1200, False)],
        [chain_10k],
        [chain_to_cycle],
        [mixed_10k],
        [dag_10k],
    ]
    return Calls(cases)
