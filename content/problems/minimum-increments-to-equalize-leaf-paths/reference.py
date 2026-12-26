class Solution:
    def minIncrease(self, n: int, edges: list[list[int]], cost: list[int]) -> int:
        neighbors = [[] for _ in range(n)]
        for a, b in edges:
            neighbors[a].append(b)
            neighbors[b].append(a)

        parent = [-1] * n
        score = cost.copy()
        stack = [0]
        leaves = []
        while stack:
            v = stack.pop()
            if v != 0 and len(neighbors[v]) == 1:
                leaves.append(v)
            for child in neighbors[v]:
                if child != parent[v]:
                    parent[child] = v
                    score[child] += score[v]
                    stack.append(child)

        leaves.sort(key=lambda leaf: score[leaf], reverse=True)
        first_score = [0] * n
        answer = 0
        for leaf in leaves:
            v = leaf
            while v != -1 and first_score[v] == 0:
                first_score[v] = score[leaf]
                v = parent[v]
            if v != -1 and first_score[v] > score[leaf]:
                answer += 1

        return answer


def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, Ints, parse_call_args
    args = parse_call_args(raw_input, 3)
    n = Int(args[0], 2, 100_000)
    edges = EdgePairs(args[1], n - 1, 0, n - 1)
    Ints(args[2], n, n, 1, 1_000_000_000)
    CheckTree(n, edges, 0)


def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        Calls,
        ChainWithLeaves,
        Mulberry32,
        PathShape,
        RandomShape,
        StarShape,
        TreeEdges,
    )
    random = Mulberry32(seed)

    def make_input(parent: list[int], cost_fn) -> list[object]:
        n = len(parent)
        return [n, TreeEdges(random, parent, 0, True), [cost_fn() for _ in range(n)]]

    def up_to(most: int):
        return lambda: Between(random, 1, most)

    equal = Between(random, 1, 1_000_000_000)
    return Calls([
        make_input(PathShape(2), up_to(1_000_000_000)),
        make_input(StarShape(10), lambda: equal),
        make_input(StarShape(10), up_to(1_000_000_000)),
        make_input(PathShape(10), up_to(1_000_000_000)),
        make_input(RandomShape(random, 10), up_to(3)),
        *(
            make_input(RandomShape(random, Between(random, 100, 5000)), up_to(most))
            for most in (3, 3, 1_000_000_000, 1_000_000_000)
        ),
        make_input(PathShape(50000), up_to(1_000_000_000)),
        make_input(RandomShape(random, 50000), up_to(3)),
        make_input(ChainWithLeaves(50000), up_to(1_000_000_000)),
    ])
