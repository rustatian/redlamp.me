class Solution:
    def maxOnesRectangle(self, grid: list[str]) -> int:
        w = len(grid[0])
        heights = [0] * w
        best = 0
        for row in grid:
            for c, ch in enumerate(row):
                heights[c] = heights[c] + 1 if ch == "1" else 0
            st: list[int] = []
            for i in range(w + 1):
                val = heights[i] if i < w else 0
                while st and heights[st[-1]] >= val:
                    hh = heights[st.pop()]
                    left = st[-1] if st else -1
                    area = hh * (i - left - 1)
                    if area > best:
                        best = area
                st.append(i)
        return best


def validate(raw_input: str) -> None:
    from constraints import Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    grid = args[0]
    Need(isinstance(grid, (list, tuple)) and 1 <= len(grid) <= 200)
    w = None
    for row in grid:
        Need(isinstance(row, str) and 1 <= len(row) <= 200 and set(row) <= {"0", "1"})
        if w is None:
            w = len(row)
        else:
            Need(len(row) == w)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    cases = [
        [["0"]],
        [["1"]],
        [["000", "000"]],
        [["111", "111", "111"]],
        [["".join("1" if (r + c) % 2 == 0 else "0" for c in range(10)) for r in range(10)]],
        [["1" * 200]],
        [["1" for _ in range(200)]],
        [["".join("1" if Between(random, 0, 9) < 8 else "0" for _ in range(40)) for _ in range(40)]],
        [["".join("1" if Between(random, 0, 9) < 6 else "0" for _ in range(80)) for _ in range(80)]],
        [["1" * 200 for _ in range(200)]],
        [["".join("1" if Between(random, 0, 9) < 9 else "0" for _ in range(200)) for _ in range(200)]],
        [["0" * 200 for _ in range(200)]],
    ]
    return Calls(cases)
