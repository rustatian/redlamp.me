import random


class Solution:
    def findKthLargest(self, nums: list[int], k: int) -> int:
        t = k - 1  # место ответа, если поставить числа по убыванию
        lo, hi = 0, len(nums) - 1
        while True:
            p = nums[random.randint(lo, hi)]
            lt, i, gt = lo, lo, hi
            while i <= gt:
                if nums[i] > p:
                    nums[lt], nums[i] = nums[i], nums[lt]
                    lt += 1
                    i += 1
                elif nums[i] < p:
                    nums[gt], nums[i] = nums[i], nums[gt]
                    gt -= 1
                else:
                    i += 1
            # теперь nums[lo:lt] больше p, nums[lt:gt + 1] равны p, nums[gt + 1:hi + 1] меньше p
            if t < lt:
                hi = lt - 1
            elif t > gt:
                lo = gt + 1
            else:
                return p


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 100_000, -10_000, 10_000)
    Int(args[1], 1, len(nums))
