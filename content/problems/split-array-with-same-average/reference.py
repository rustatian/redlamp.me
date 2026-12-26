class Solution:
    def splitArraySameAverage(self, nums: list[int]) -> bool:
        n = len(nums)
        if n == 1:
            return False

        total = sum(nums)
        b = [n * x - total for x in nums]
        mid = n // 2

        def subset_sums(arr: list[int]) -> list[int]:
            sums = [0]
            for x in arr:
                sums.extend([s + x for s in sums])
            return sums

        left_list = subset_sums(b[:mid])
        left_nonempty = set(left_list[1:])
        if 0 in left_nonempty:
            return True
        left_proper = set(left_list[1:-1])

        right_list = subset_sums(b[mid:])
        last = len(right_list) - 1
        for idx in range(1, len(right_list)):
            rs = right_list[idx]
            if rs == 0:
                return True
            if idx == last:
                if -rs in left_proper:
                    return True
            elif -rs in left_nonempty:
                return True

        return False


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 30, 0, 10_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32

    random = Mulberry32(seed)
    out = [
        "[[0]]",
        "[[5,5]]",
        "[[1,3]]",
        "[[0,0,0,0]]",
        "[[1,2,3,4]]",
        "[[6,8,18,3,1]]",
    ]
    for n in (6, 12, 18, 22, 26):
        out.append(Call(List(random, n, 0, 10_000)))
    # Build a guaranteed solvable 26-element case from two identical halves.
    half = List(random, 13, 1, 500)
    out.append(Call(half + half))
    return out
