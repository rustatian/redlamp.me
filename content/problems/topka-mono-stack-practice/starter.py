def left_smaller(a: list[int]) -> list[int]:
    # TODO: верни список left, где left[i] это ближайший индекс слева с a[j] < a[i] (или -1).
    pass


def right_smaller(a: list[int]) -> list[int]:
    # TODO: верни список right, где right[i] это ближайший индекс справа с a[j] < a[i] (или n).
    pass


class Solution:
    def nearestSmallerSpans(self, a: list[int]) -> list[int]:
        left = left_smaller(a)
        right = right_smaller(a)
        return [right[i] - left[i] - 1 for i in range(len(a))]
