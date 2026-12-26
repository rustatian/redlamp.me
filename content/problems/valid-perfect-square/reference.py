class Solution:
    def isPerfectSquare(self, num: int) -> bool:
        lo, hi = 1, num  # x не больше x * x = num
        while lo <= hi:
            mid = (lo + hi) // 2
            if mid * mid == num:
                return True
            if mid * mid < num:
                lo = mid + 1
            else:
                hi = mid - 1
        return False


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 2_147_483_647)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    max_int32 = 2_147_483_647
    cases: list[list[object]] = [
        [1],
        [2],
        [3],
        [4],
        [2_147_395_600],
        [2_147_395_599],
        [2_147_395_601],
        [max_int32],
    ]
    offsets = (0, -1, 1)
    for i in range(4):
        if i == 3:
            cases.append([Between(random, 1, max_int32)])
        else:
            x = Between(random, 2, 46_340)
            cases.append([x * x + offsets[i]])
    cases.extend([
        [46_339 * 46_339],
        [46_340 * 46_340 + 46_340],
    ])
    return Calls(cases)
