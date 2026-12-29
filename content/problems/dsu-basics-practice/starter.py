class DSU:
    def __init__(self, n: int) -> None:
        self.parent = list(range(n))
        self.size = [1] * n

    def find(self, x: int) -> int:
        # TODO: найди корень root группы вершины x циклом while self.parent[root] != root.
        # TODO: выполни Path Compression: ещё раз пройди от x до root и направь self.parent[node] = root.
        # TODO: верни root.
        pass

    def union(self, a: int, b: int) -> bool:
        # TODO: найди корни ra = self.find(a) и rb = self.find(b).
        # TODO: если ra == rb, верни False.
        # TODO: по правилу Union by Size подвесь меньшую группу под большую (обнови self.parent и self.size).
        # TODO: верни True.
        pass


class Solution:
    def countComponents(self, n: int, edges: list[list[int]]) -> int:
        dsu = DSU(n)
        components = n
        for u, v in edges:
            if dsu.union(u, v):
                components -= 1
        return components
