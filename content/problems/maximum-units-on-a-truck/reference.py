class Solution:
    def maximumUnits(self, boxTypes: list[list[int]], truckSize: int) -> int:
        ordered = sorted(boxTypes, key=lambda box: box[1], reverse=True)
        left = truckSize
        total = 0
        for count, units in ordered:
            take = min(count, left)
            total += take * units
            left -= take
            if left == 0:
                break
        return total


def validate(raw_input: str) -> None:
    from constraints import Int, Pairs, parse_call_args
    args = parse_call_args(raw_input, 2)
    Pairs(args[0], 1, 1_000, 1, 1_000)
    Int(args[1], 1, 1_000_000)
