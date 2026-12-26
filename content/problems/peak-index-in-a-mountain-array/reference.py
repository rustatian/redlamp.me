class Solution:
    def peakIndexInMountainArray(self, arr: list[int]) -> int:
        lo, hi = 0, len(arr) - 1
        while lo < hi:
            mid = (lo + hi) // 2
            if arr[mid] > arr[mid + 1]:
                hi = mid  # «да»: вершина в mid или левее
            else:
                lo = mid + 1  # «нет»: mid левее вершины
        return lo


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    arr = Ints(args[0], 3, 100_000, 0, 1_000_000)
    peak = len(arr) - 1
    for i in range(len(arr) - 1):
        if arr[i] > arr[i + 1]:
            peak = i
            break
    # A mountain increases strictly up to the peak and decreases strictly after it.
    Need(0 < peak < len(arr) - 1)
    for i in range(1, len(arr)):
        Need(arr[i - 1] != arr[i] and (arr[i - 1] < arr[i]) == (i <= peak))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    # Return n numbers that rise strictly up to peak and fall strictly after peak.
    def mountain(n: int, peak: int) -> list[int]:
        arr = [0] * n
        arr[peak] = Between(random, 5 * n, 1_000_000)
        for i in range(peak - 1, -1, -1):
            arr[i] = arr[i + 1] - Between(random, 1, 5)
        for i in range(peak + 1, n):
            arr[i] = arr[i - 1] - Between(random, 1, 5)
        return arr

    cases: list[list[object]] = [
        [[0, 1, 0]],
        [[0, 1_000_000, 0]],
        [[0, 1, 2, 3, 1]],
        [[0, 5, 4, 3, 2, 1]],
        [[0, 1, 2, 3, 4, 0]],
    ]
    for _ in range(4):
        n = Between(random, 3, 2000)
        cases.append([mountain(n, Between(random, 1, n - 2))])
    cases.extend([
        [mountain(100_000, 1)],
        [mountain(100_000, 100_000 - 2)],
        [mountain(100_000, Between(random, 1, 100_000 - 2))],
    ])
    return Calls(cases)
