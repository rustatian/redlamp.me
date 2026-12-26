class Solution:
    def getCommon(self, nums1: list[int], nums2: list[int]) -> int:
        i, j = 0, 0
        while i < len(nums1) and j < len(nums2):
            if nums1[i] == nums2[j]:
                return nums1[i]
            if nums1[i] < nums2[j]:
                i += 1  # nums1[i] меньше всех чисел nums2[j:], его там нет
            else:
                j += 1  # nums2[j] меньше всех чисел nums1[i:], его там нет
        return -1


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    a = Ints(args[0], 1, 100_000, 1, 1_000_000_000)
    b = Ints(args[1], 1, 100_000, 1, 1_000_000_000)
    Need(all(a[i - 1] <= a[i] for i in range(1, len(a))))
    Need(all(b[i - 1] <= b[i] for i in range(1, len(b))))
