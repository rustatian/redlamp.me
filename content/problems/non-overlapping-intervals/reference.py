class Solution:
    def eraseOverlapIntervals(self, intervals: list[list[int]]) -> int:
        ordered = sorted(intervals, key=lambda seg: seg[1])
        kept = 1
        last_end = ordered[0][1]
        for start, end in ordered[1:]:
            if start >= last_end:
                kept += 1
                last_end = end
        return len(intervals) - kept


def validate(raw_input: str) -> None:
    from constraints import Need, Pairs, parse_call_args
    args = parse_call_args(raw_input, 1)
    segs = Pairs(args[0], 1, 100_000, -50_000, 50_000)
    for a, b in segs:
        Need(a < b)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[[0, 1]]],
        [[[0, 10], [1, 2], [3, 4]]],
        [[[0, 5], [4, 6], [5, 10]]],
        [[[-50000, 0], [0, 50000], [-50000, 50000]]],
        [[[-5, -2], [-3, 1], [0, 2], [2, 4]]],
        [[[1, 4], [2, 3], [3, 5], [4, 6]]],
    ])
    for n in (3, 8, 25, 150, 1000, 10000):
        segs: list[list[int]] = []
        for _ in range(n):
            a = Between(random, -50000, 49999)
            b = min(50000, a + Between(random, 1, 400))
            segs.append([a, b])
        inputs.append(Call(segs))
    return inputs
