class Solution:
    def maxHistogramArea(self, heights: list[int]) -> int:
        n = len(heights)
        st: list[int] = []
        best = 0
        for i in range(n + 1):
            val = heights[i] if i < n else 0
            while st and heights[st[-1]] >= val:
                hh = heights[st.pop()]
                left = st[-1] if st else -1
                area = hh * (i - left - 1)
                if area > best:
                    best = area
            st.append(i)
        return best


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, 0, 10**9)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    cases = [
        [[0]],
        [[10**9]],
        [[10**9, 10**9, 10**9]],
        [[0, 5, 0, 4, 4, 0]],
        [[1, 2, 3, 4, 5, 6, 7, 8]],
        [[8, 7, 6, 5, 4, 3, 2, 1]],
        [[Between(random, 0, 20) for _ in range(100)]],
        [[Between(random, 0, 10**9) for _ in range(1000)]],
        [[i + 1 for i in range(30_000)]],
        [[10**9] * 10_000],
        [[Between(random, 0, 10**9) for _ in range(20_000)]],
        [[Between(random, 1, 999) for _ in range(100_000)]],
    ]
    return Calls(cases)
