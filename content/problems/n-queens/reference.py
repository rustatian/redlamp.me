class Solution:
    def solveNQueens(self, n: int) -> list[list[str]]:
        res = []
        queens = []  # queens[r]: столбец ферзя строки r
        cols, diag1, diag2 = set(), set(), set()

        def place(r):
            if r == n:
                res.append(["." * c + "Q" + "." * (n - 1 - c) for c in queens])
                return
            for c in range(n):
                if c in cols or r - c in diag1 or r + c in diag2:
                    continue  # клетку (r, c) бьёт ферзь выше
                cols.add(c)  # поставить ферзя
                diag1.add(r - c)
                diag2.add(r + c)
                queens.append(c)
                place(r + 1)  # следующая строка
                queens.pop()  # убрать ферзя
                cols.remove(c)
                diag1.remove(r - c)
                diag2.remove(r + c)

        place(0)
        return res


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 9)
