class Solution:
    def canBalanceOneSwap(self, grid: list[list[int]]) -> bool:
        h, w = len(grid), len(grid[0])
        rsum = [sum(row) for row in grid]
        csum = [sum(grid[r][c] for r in range(h)) for c in range(w)]
        # TODO: обработай h != w, total % h != 0 и 4 случая bad_r / bad_c: (0,0), (2,2), (2,0), (0,2).
        pass
