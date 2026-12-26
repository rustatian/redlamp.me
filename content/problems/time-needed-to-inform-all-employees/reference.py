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
