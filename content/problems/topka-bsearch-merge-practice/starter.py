def count_inversions(nums: list[int]) -> int:
    # TODO: посчитай строгие инверсии итеративным Merge Sort.
    pass


def min_max_chunk_sum(nums: list[int], parts: int) -> int:
    # TODO: найди минимальный максимум суммы куска через Binary Search.
    pass


class Solution:
    def countInversionsAndSplit(self, nums: list[int], parts: int) -> list[int]:
        return [count_inversions(nums), min_max_chunk_sum(nums, parts)]
