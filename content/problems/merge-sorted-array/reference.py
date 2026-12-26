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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)

    # Put m sorted values and n trailing zeros in nums1.
    def make_input(m: int, n: int, hi: int) -> list[object]:
        nums1 = sorted(List(random, m, -hi, hi)) + [0] * n
        return [nums1, m, sorted(List(random, n, -hi, hi)), n]

    cases: list[list[object]] = [
        [[1], 1, [], 0],
        [[0], 0, [1], 1],
        [[4, 5, 6, 0, 0, 0], 3, [1, 2, 3], 3],
        [[1, 2, 3, 0, 0, 0], 3, [4, 5, 6], 3],
        [[2, 2, 0, 0], 2, [2, 2], 2],
        [[-1_000_000_000, 1_000_000_000, 0], 2, [0], 1],
        [[0, 0, 0], 0, [-5, -5, -5], 3],
    ]
    for _ in range(4):
        m = Between(random, 0, 30)
        least = 1 if m == 0 else 0
        n = Between(random, least, 30)
        hi = 20 if random() < 0.5 else 1_000_000_000
        cases.append(make_input(m, n, hi))
    cases.append(make_input(100, 100, 1_000_000_000))
    cases.append(make_input(1, 199, 1_000_000_000))
    return Calls(cases)
