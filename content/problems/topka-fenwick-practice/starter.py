class Fenwick:
    def __init__(self, n: int) -> None:
        self.n = n
        self.bit = [0] * (n + 1)

    def add(self, idx: int, delta: int) -> None:
        # TODO: прибавь delta к позиции idx и всем предкам через i += i & -i.
        pass

    def prefix(self, idx: int) -> int:
        # TODO: верни префиксную сумму на [1..idx] через i -= i & -i.
        pass


class Solution:
    def fenwickProcess(self, n: int, ops: list[list[int]]) -> list[int]:
        fw = Fenwick(n)
        ans: list[int] = []
        for op, a, b in ops:
            if op == 1:
                fw.add(a, b)
            else:
                ans.append(fw.prefix(b) - fw.prefix(a - 1))
        return ans
