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
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def heap_shape(n: int) -> list[int]:
        return [(v + 1) // 2 - 1 for v in range(n)]

    def random_binary(n: int) -> list[int]:
        parent = [0] * n
        parent[0] = -1
        children = [0] * n
        free = [0]
        for v in range(1, n):
            i = Between(random, 0, len(free) - 1)
            p = free[i]
            parent[v] = p
            children[p] += 1
            if children[p] == 2:
                free[i] = free[-1]
                free.pop()
            free.append(v)
        return parent

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def parents_of(parent: list[int], label: list[int]) -> list[int]:
        parents = [0] * len(parent)
        for v, p in enumerate(parent):
            parents[label[v]] = -1 if p == -1 else label[p]
        return parents

    def make_input(parent: list[int]) -> list[object]:
        return [parents_of(parent, labels(len(parent), 0, True))]

    return Calls([
        [[-1, 0]],
        [[-1, 0, 0]],
        make_input(path_shape(5)),
        [heap_shape(7)],
        make_input(random_binary(10)),
        *(make_input(random_binary(Between(random, 100, 5000))) for _ in range(4)),
        make_input(path_shape(100000)),
        make_input(heap_shape(100000)),
        make_input(random_binary(100000)),
    ])
