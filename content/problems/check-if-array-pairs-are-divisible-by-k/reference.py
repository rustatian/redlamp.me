class Solution:
    def canArrange(self, arr: list[int], k: int) -> bool:
        waiting = {}
        for x in arr:
            r = x % k
            other = (-r) % k
            if other in waiting:
                waiting[other] -= 1
                if waiting[other] == 0:
                    del waiting[other]
            else:
                waiting[r] = waiting.get(r, 0) + 1
        return not waiting


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    arr = Ints(args[0], 1, 100_000, -1_000_000_000, 1_000_000_000)
    Need(len(arr) % 2 == 0)
    Int(args[1], 1, 100_000)
