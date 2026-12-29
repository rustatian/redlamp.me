class DSU:
    def __init__(self, n: int) -> None:
        self.parent = list(range(n))
        self.size = [1] * n

    def find(self, x: int) -> int:
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:
            nxt = self.parent[x]
            self.parent[x] = root
            x = nxt
        return root

    def union(self, a: int, b: int) -> bool:
        ra = self.find(a)
        rb = self.find(b)
        if ra == rb:
            return False
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        return True


class Solution:
    def minimumSpanningCost(self, n: int, edges: list[list[int]]) -> int:
        # TODO: если n == 1, верни 0.
        # TODO: создай dsu = DSU(n), total = 0 и used = 0.
        # TODO: сделай Sorting списка edges по весу (edge[2]).
        # TODO: для каждого ребра (u, v, w): если dsu.union(u, v) вернул True,
        #       прибавь w к total, увеличь used и верни total при used == n - 1.
        # TODO: если после цикла used < n - 1, верни -1.
        pass
