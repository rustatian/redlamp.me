class Solution:
    def maximumSubarraySum(self, nums: list[int], k: int) -> int:
        cnt = {}  # число -> сколько раз оно стоит в окне
        total = 0  # сумма окна
        best = 0
        for r, x in enumerate(nums):
            cnt[x] = cnt.get(x, 0) + 1
            total += x
            if r >= k:  # в окне k + 1 чисел: самое левое число уходит
                y = nums[r - k]
                cnt[y] -= 1
                if cnt[y] == 0:
                    del cnt[y]  # ключ со счётчиком 0 исказил бы len(cnt)
                total -= y
            if len(cnt) == k:  # k чисел и k разных ключей: все числа разные
                best = max(best, total)
        return best


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 100_000, 1, 100_000)
    Int(args[1], 1, len(nums))
