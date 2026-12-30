def build_prefix_2d(grid: list[list[int]]) -> list[list[int]]:
    # TODO: построй таблицу pref размером (rows + 1) x (cols + 1) с нулевыми границами.
    pass


def rect_sum(pref: list[list[int]], r1: int, c1: int, r2: int, c2: int) -> int:
    # TODO: верни сумму прямоугольника (r1, c1)..(r2, c2) за O(1).
    pass


class Solution:
    def querySubmatrices(
        self, grid: list[list[int]], queries: list[list[int]]
    ) -> list[int]:
        pref = build_prefix_2d(grid)
        return [rect_sum(pref, r1, c1, r2, c2) for r1, c1, r2, c2 in queries]
