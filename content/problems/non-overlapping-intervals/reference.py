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
