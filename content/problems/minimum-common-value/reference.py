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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Distinct, List, Mulberry32

    random = Mulberry32(seed)

    def sorted_values(n: int, lo: int, hi: int) -> list[int]:
        return sorted(List(random, n, lo, hi))

    # 2*v + 1 in nums1 and 2*v + 2 in nums2 are odd and even, so 10^9 at the end is the only common value.
    def halves(n: int, add: int) -> list[int]:
        values = sorted(Distinct(random, n, 0, 500_000_000 - add))
        return [2 * v + add for v in values] + [1_000_000_000]

    odd = halves(99_999, 1)
    even = halves(99_999, 2)
    one = sorted_values(100_000, 1, 1_000_000_000)
    cases: list[list[object]] = [
        [[1], [1]],
        [[1], [2]],
        [[2], [1]],
        [[1, 1, 1], [1]],
        [[1, 2, 3], [4, 5, 6]],
        [[1_000_000_000], [1_000_000_000]],
    ]
    for _ in range(5):
        hi = Between(random, 10, 1_000_000_000)
        cases.append([
            sorted_values(Between(random, 1, 5000), 1, hi),
            sorted_values(Between(random, 1, 5000), 1, hi),
        ])
    cases.extend([
        [[2 * i + 1 for i in range(100_000)], [2 * i + 2 for i in range(100_000)]],
        [odd, even],
        [[one[Between(random, 0, len(one) - 1)]], one],
    ])
    return Calls(cases)
