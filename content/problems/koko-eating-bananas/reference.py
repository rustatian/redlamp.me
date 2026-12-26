class Solution:
    def minEatingSpeed(self, piles: list[int], h: int) -> int:
        lo, hi = 1, max(piles)
        while lo < hi:
            mid = (lo + hi) // 2
            hours = sum((p + mid - 1) // mid for p in piles)
            if hours <= h:
                hi = mid  # mid подходит: ответ не больше mid
            else:
                lo = mid + 1  # при скорости mid часов больше h: при меньшей скорости их тоже больше
        return lo


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    piles = Ints(args[0], 1, 10_000, 1, 1_000_000_000)
    Int(args[1], len(piles), 1_000_000_000)
