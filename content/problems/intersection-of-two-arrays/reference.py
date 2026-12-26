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
