class Solution:
    def merge(self, nums1: list[int], m: int, nums2: list[int], n: int) -> None:
        i, j, write = m - 1, n - 1, m + n - 1
        while j >= 0:  # при j = -1 ячейки от 0 до i уже на своих местах
            if i >= 0 and nums1[i] > nums2[j]:
                nums1[write] = nums1[i]
                i -= 1
            else:
                nums1[write] = nums2[j]
                j -= 1
            write -= 1


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 4)
    mm = Int(args[1], 0, 200)
    nn = Int(args[3], 0, 200)
    Need(1 <= mm + nn <= 200)
    a = Ints(args[0], mm + nn, mm + nn, -1_000_000_000, 1_000_000_000)
    b = Ints(args[2], nn, nn, -1_000_000_000, 1_000_000_000)
    Need(all(b[i] <= b[i + 1] for i in range(len(b) - 1)))
    Need(all(a[i] <= a[i + 1] for i in range(mm - 1)))
    # The statement puts zeros into the last n places of nums1.
    Need(all(x == 0 for x in a[mm:]))
