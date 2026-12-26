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
