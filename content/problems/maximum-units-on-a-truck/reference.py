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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[[1, 1]], 1],
        [[[5, 10]], 3],
        [[[2, 3], [4, 1]], 10],
        [[[1, 5], [2, 3], [3, 3]], 4],
        [[[1000, 1000], [1000, 999]], 1_000_000],
    ])
    for n in (2, 5, 10, 40, 200, 1000):
        boxes = [[Between(random, 1, 1000), Between(random, 1, 1000)] for _ in range(n)]
        truck = Between(random, 1, n * 600)
        inputs.append(Call(boxes, min(truck, 1_000_000)))
    return inputs
