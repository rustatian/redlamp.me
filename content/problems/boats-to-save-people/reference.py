class Solution:
    def numRescueBoats(self, people: list[int], limit: int) -> int:
        cnt = [0] * (limit + 1)  # cnt[w]: сколько людей весят w
        for w in people:
            cnt[w] += 1
        lo, hi = 1, limit
        left = len(people)
        boats = 0
        while left > 0:
            while cnt[hi] == 0:
                hi -= 1
            cnt[hi] -= 1  # самый тяжёлый садится в новую лодку
            left -= 1
            boats += 1
            if left > 0:
                while cnt[lo] == 0:
                    lo += 1
                if lo + hi <= limit:
                    cnt[lo] -= 1  # самый лёгкий едет с ним
                    left -= 1
        return boats


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    lim = Int(args[1], 1, 30_000)
    Ints(args[0], 1, 50_000, 1, lim)
