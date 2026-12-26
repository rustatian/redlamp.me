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
    from gen import Between, Calls, ChainWithLeaves, Labels, Mulberry32, PathShape, RandomShape
    random = Mulberry32(seed)

    def company(parent: list[int], least: int, most: int) -> list[object]:
        n = len(parent)
        label = Labels(random, n, 0, False)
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
        company(RandomShape(random, 10), 1, 9),
        *(company(RandomShape(random, Between(random, 100, 5000)), 0, 1000) for _ in range(4)),
        [100000, 0, PathShape(100000), [min(99999 - i, 1) * 1000 for i in range(100000)]],
        company(ChainWithLeaves(100000), 0, 1000),
        company(RandomShape(random, 100000), 0, 1000),
        company(RandomShape(random, 100000), 1000, 1000),
    ])
