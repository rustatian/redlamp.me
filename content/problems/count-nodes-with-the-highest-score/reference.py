class Solution:
    def countHighestScoreNodes(self, parents: list[int]) -> int:
        n = len(parents)
        pending = [0] * n
        for v in range(1, n):
            pending[parents[v]] += 1
        ready = [v for v in range(n) if pending[v] == 0]

        size = [1] * n
        product = [1] * n
        while ready:
            v = ready.pop()
            p = parents[v]
            if p != -1:
                size[p] += size[v]
                product[p] *= size[v]
                pending[p] -= 1
                if pending[p] == 0:
                    ready.append(p)
                product[v] *= n - size[v]

        return product.count(max(product))


def validate(raw_input: str) -> None:
    from constraints import CheckParentTree, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 1)
    parents = Ints(args[0], 2, 100_000, -1, 99_999)
    n = len(parents)
    CheckParentTree(parents, 0)
    deg = [0] * n
    for p in parents:
        if p != -1:
            deg[p] += 1
            Need(deg[p] <= 2)


def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        Calls,
        HeapShape,
        Labels,
        Mulberry32,
        ParentsOf,
        PathShape,
        RandomBinaryShape,
    )
    random = Mulberry32(seed)

    def make_input(parent: list[int]) -> list[object]:
        return [ParentsOf(parent, Labels(random, len(parent), 0, True))]

    return Calls([
        [[-1, 0]],
        [[-1, 0, 0]],
        make_input(PathShape(5)),
        [HeapShape(7)],
        make_input(RandomBinaryShape(random, 10)),
        *(make_input(RandomBinaryShape(random, Between(random, 100, 5000))) for _ in range(4)),
        make_input(PathShape(100000)),
        make_input(HeapShape(100000)),
        make_input(RandomBinaryShape(random, 100000)),
    ])
