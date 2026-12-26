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
