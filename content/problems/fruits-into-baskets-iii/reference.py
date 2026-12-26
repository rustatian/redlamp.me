from math import isqrt


class Solution:
    def numOfUnplacedFruits(self, fruits: list[int], baskets: list[int]) -> int:
        n = len(baskets)
        b = max(1, isqrt(n))
        b_max = [max(baskets[i : i + b]) for i in range(0, n, b)]
        unplaced = 0
        for f in fruits:
            placed = False
            for blk, mx in enumerate(b_max):
                if mx < f:
                    continue
                start = blk * b
                end = min(n, start + b)
                for j in range(start, end):
                    if baskets[j] >= f:
                        baskets[j] = 0
                        b_max[blk] = max(baskets[start:end])
                        placed = True
                        break
                if placed:
                    break
            if not placed:
                unplaced += 1
        return unplaced


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 2)
    fruits = Ints(args[0], 1, 100_000, 1, 1_000_000_000)
    n = len(fruits)
    Ints(args[1], n, n, 1, 1_000_000_000)
