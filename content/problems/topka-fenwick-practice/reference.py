class Fenwick:
    def __init__(self, n: int) -> None:
        self.n = n
        self.bit = [0] * (n + 1)

    def add(self, idx: int, delta: int) -> None:
        i = idx
        n = self.n
        bit = self.bit
        while i <= n:
            bit[i] += delta
            i += i & -i

    def prefix(self, idx: int) -> int:
        s = 0
        i = idx
        bit = self.bit
        while i > 0:
            s += bit[i]
            i -= i & -i
        return s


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


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 1, 50_000)
    ops = args[1]
    Need(isinstance(ops, (list, tuple)) and 1 <= len(ops) <= 40_000)
    for item in ops:
        Need(isinstance(item, (list, tuple)) and len(item) == 3)
        op = Int(item[0], 1, 2)
        if op == 1:
            Int(item[1], 1, n)
            Int(item[2], -10**6, 10**6)
        else:
            l = Int(item[1], 1, n)
            Int(item[2], l, n)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def rand_ops(n: int, q: int) -> list[list[int]]:
        out = []
        for _ in range(q):
            if Between(random, 0, 1) == 0:
                out.append([1, Between(random, 1, n), Between(random, -10**6, 10**6)])
            else:
                l = Between(random, 1, n)
                r = Between(random, l, n)
                out.append([2, l, r])
        return out

    return Calls([
        [1, [[2, 1, 1], [1, 1, -10], [2, 1, 1]]],
        [8, [[1, i, i] for i in range(1, 9)] + [[2, 1, 8], [2, 3, 6]]],
        [16, [[1, 1, 100], [1, 16, -50], [2, 1, 16], [2, 2, 15]]],
        [100, rand_ops(100, 200)],
        [1000, rand_ops(1000, 1500)],
        [10_000, [[1, 1, 1], [1, 10_000, 2]] + [[2, 1, 10_000]] * 5000],
        [50_000, [[1, i % 50_000 + 1, 10**6] for i in range(10_000)] + [[2, 1, 50_000]] * 5000],
        [20_000, rand_ops(20_000, 10_000)],
        [30_000, [[1, 15_000, -10**6]] * 2000 + [[2, 1, 30_000]] * 2000],
        [5000, [[1, i, -i] for i in range(1, 5001)] + [[2, 1, i] for i in range(1, 5001)]],
    ])
