class Solution:
    def intersection(self, nums1: list[int], nums2: list[int]) -> list[int]:
        seen = set(nums1)
        answer = []
        for x in nums2:
            if x in seen:
                answer.append(x)
                seen.remove(x)  # второй раз x не попадёт в ответ
        return answer


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 1000, 0, 1000)
    Ints(args[1], 1, 1000, 0, 1000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[0], [0]],
        [[1000], [0]],
        [[1, 1, 1], [1]],
        [[1, 2, 3], [4, 5, 6]],
        [[5, 4, 3], [3, 4, 5]],
        [[0, 1000], [1000, 0, 0]],
    ]
    for _ in range(4):
        hi = Between(random, 0, 30)
        cases.append(
            [
                List(random, Between(random, 1, 40), 0, hi),
                List(random, Between(random, 1, 40), 0, hi),
            ]
        )
    cases.append([List(random, 1000, 0, 1000), List(random, 1000, 0, 1000)])
    cases.append([List(random, 1000, 0, 30), List(random, 1000, 0, 30)])
    return Calls(cases)
