class Solution:
    def applyBitwiseTagSequence(self, nums: list[int], ops: list) -> list[int]:
        a = 7
        b = 0
        for kind, x in ops:
            if kind == "and":
                na, nb = x, 0
            elif kind == "or":
                na, nb = 7 ^ x, x
            else:
                na, nb = 7, x
            a, b = a & na, (b & na) ^ nb
        return [(v & a) ^ b for v in nums]


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums, ops = args[0], args[1]
    Need(isinstance(nums, (list, tuple)) and 1 <= len(nums) <= 40_000)
    Need(isinstance(ops, (list, tuple)) and len(ops) <= 40_000)
    for v in nums:
        Int(v, 0, 7)
    for op in ops:
        Need(isinstance(op, (list, tuple)) and len(op) == 2)
        Need(op[0] in ("and", "or", "xor"))
        Int(op[1], 0, 7)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    kinds = ("and", "or", "xor")
    return Calls([
        [[0, 1, 2, 3, 4, 5, 6, 7], []],
        [[0, 1, 2, 3, 4, 5, 6, 7], [["and", 0]]],
        [[0, 1, 2, 3, 4, 5, 6, 7], [["or", 7]]],
        [[0, 1, 2, 3, 4, 5, 6, 7], [["xor", 7], ["xor", 7]]],
        [[Between(random, 0, 7) for _ in range(50)], [[kinds[Between(random, 0, 2)], Between(random, 0, 7)] for _ in range(100)]],
        [[i % 8 for i in range(10_000)], [["or", 5], ["and", 3], ["xor", 6]] * 2000],
        [[Between(random, 0, 7) for _ in range(20_000)], [[kinds[Between(random, 0, 2)], Between(random, 0, 7)] for _ in range(10_000)]],
        [[7] * 10_000, [["and", 5], ["or", 2], ["xor", 7]] * 3000],
        [[0] * 5000, [["xor", i % 8] for i in range(5000)]],
        [[3, 6, 1, 4], [[kinds[Between(random, 0, 2)], Between(random, 0, 7)] for _ in range(15_000)]],
    ])
