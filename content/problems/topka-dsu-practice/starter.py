class DSU:
    def __init__(self, n: int) -> None:
        self.parent = list(range(n))
        self.size = [1] * n
        self.components = n
        self.max_size = 1

    def find(self, x: int) -> int:
        # TODO: реализуй итеративный Path Compression.
        pass

    def union(self, a: int, b: int) -> None:
        # TODO: реализуй Union by Size и обнови components и max_size.
        pass


class Solution:
    def trackComponents(self, n: int, edges: list[list[int]]) -> list[list[int]]:
        dsu = DSU(n)
        ans: list[list[int]] = []
        for u, v in edges:
            dsu.union(u, v)
            ans.append([dsu.components, dsu.max_size])
        return ans
