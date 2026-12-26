class Solution:
    def numOfMinutes(
        self, n: int, headID: int, manager: list[int], informTime: list[int]
    ) -> int:
        arrived = [-1] * n
        arrived[headID] = 0
        for employee in range(n):
            node = employee
            path = []
            while arrived[node] == -1:
                path.append(node)
                node = manager[node]

            while path:
                node = path.pop()
                boss = manager[node]
                arrived[node] = arrived[boss] + informTime[boss]
        return max(arrived)


def validate(raw_input: str) -> None:
    from constraints import CheckParentTree, Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 4)
    n = Int(args[0], 1, 100_000)
    head = Int(args[1], 0, n - 1)
    manager = Ints(args[2], n, n, -1, n - 1)
    inform = Ints(args[3], n, n, 0, 1_000)
    CheckParentTree(manager, head)
    has_child = [False] * n
    for p in manager:
        if p != -1:
            has_child[p] = True
    for v in range(n):
        Need(has_child[v] or inform[v] == 0)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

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

    def company(parent: list[int], least: int, most: int) -> list[object]:
        n = len(parent)
        label = labels(n, 0, False)
        manager = [0] * n
        boss = [False] * n
        for v, p in enumerate(parent):
            manager[label[v]] = -1
            if p != -1:
                manager[label[v]] = label[p]
                boss[p] = True
        inform = [0] * n
        for v, is_boss in enumerate(boss):
            if is_boss:
                inform[label[v]] = Between(random, least, most)
        return [n, label[0], manager, inform]

    chain = [i + 1 for i in range(10)]
    chain[9] = -1
    return Calls([
        [1, 0, [-1], [0]],
        [8, 0, [-1, 0, 0, 0, 0, 0, 0, 0], [1000, 0, 0, 0, 0, 0, 0, 0]],
        [8, 7, [7, 7, 7, 7, 7, 7, 7, -1], [0, 0, 0, 0, 0, 0, 0, 5]],
        [10, 9, chain, [min(i, 1) * Between(random, 1, 1000) for i in range(10)]],
        company(random_shape(10), 1, 9),
        *(company(random_shape(Between(random, 100, 5000)), 0, 1000) for _ in range(4)),
        [100000, 0, path_shape(100000), [min(99999 - i, 1) * 1000 for i in range(100000)]],
        company(chain_with_leaves(100000), 0, 1000),
        company(random_shape(100000), 0, 1000),
        company(random_shape(100000), 1000, 1000),
    ])
