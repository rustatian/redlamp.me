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


def generate_hidden(seed: int) -> list[str]:
    import math
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    # Keep x + y = t as the unique answer pair.
    # For every other pair that sums to t, keep one value in pool.
    # Keep values near t / 2 using spread so small spread creates duplicates.
    def make_input(n: int, t: int, spread: int) -> list[object]:
        lo = max(-1000, t - 1000, math.ceil((t - spread) / 2))
        hi = math.floor(t / 2)
        x = Between(random, lo, hi)
        y = t - x
        pool: list[int] = []
        for v in range(-1000, 1001):
            w = t - v
            if v == x or v == y or 2 * v == t or max(2 * v - t, t - 2 * v) > spread:
                continue
            if w < -1000 or w > 1000:
                pool.append(v)
            elif v < w:
                if random() < 0.5:
                    pool.append(v)
                else:
                    pool.append(w)
        nums = [x, y]
        for _ in range(n - 2):
            nums.append(pool[Between(random, 0, len(pool) - 1)])
        return [sorted(nums), t]

    cases: list[list[object]] = [
        [[-1000, 1000], 0],
        [[-500, -500], -1000],
        [[500, 500], 1000],
        [[0, 0, 3, 4], 0],
        [[1, 3, 5, 7, 100], 101],
        [[-3, -1, 0, 2, 2, 2, 5], 5],
    ]
    for _ in range(5):
        cases.append(
            make_input(
                Between(random, 3, 60),
                Between(random, -1000, 1000),
                Between(random, 10, 4000),
            )
        )
    cases.append(make_input(30_000, Between(random, -1000, 1000), 4000))
    cases.append(make_input(30_000, Between(random, -1000, 1000), 40))
    return Calls(cases)
