class Solution:
    def twoSum(self, numbers: list[int], target: int) -> list[int]:
        n = len(numbers)
        for i in range(n - 1):
            need = target - numbers[i]
            lo, hi = i + 1, n - 1  # ищем need правее места i
            while lo <= hi:
                mid = (lo + hi) // 2
                if numbers[mid] == need:
                    return [i + 1, mid + 1]
                if numbers[mid] < need:
                    lo = mid + 1
                else:
                    hi = mid - 1


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    a = Ints(args[0], 2, 30_000, -1000, 1000)
    Need(all(a[i] <= a[i + 1] for i in range(len(a) - 1)))
    t = Int(args[1], -1000, 1000)
    seen: dict[int, int] = {}
    pairs = 0
    for x in a:
        pairs += seen.get(t - x, 0)
        seen[x] = seen.get(x, 0) + 1
    Need(pairs == 1)
