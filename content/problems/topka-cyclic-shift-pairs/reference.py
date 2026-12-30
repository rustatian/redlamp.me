class Solution:
    def countShiftPairs(self, w: int, seqs: list[list[int]]) -> int:
        counts: dict[tuple[int, ...], int] = {}
        ans = 0
        for row in seqs:
            first = row[0]
            key = tuple((x - first) % w for x in row[1:])
            prev = counts.get(key, 0)
            ans += prev
            counts[key] = prev + 1
        return ans


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    w = Int(args[0], 2, 10**9)
    seqs = args[1]
    Need(isinstance(seqs, (list, tuple)) and 1 <= len(seqs) <= 2000)
    total = 0
    for row in seqs:
        Ints(row, 1, 50, 1, w)
        total += len(row)
    Need(total <= 10_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def make_shifted_group(w: int, base: list[int], copies: int) -> list[list[int]]:
        out: list[list[int]] = []
        for _ in range(copies):
            shift = Between(random, 0, w - 1)
            out.append([((x - 1 + shift) % w) + 1 for x in base])
        return out

    cases = [
        [2, [[1]]],
        [2, [[1], [2], [1], [2], [1]]],
        [3, [[1, 2], [2, 3], [3, 1], [1, 3], [2, 1], [3, 2]]],
        [10**9, make_shifted_group(10**9, [1, 500, 10**9, 250], 10) + make_shifted_group(10**9, [1, 2, 3], 5)],
        [5, [[Between(random, 1, 5) for _ in range(3)] for _ in range(80)]],
        [4, [[Between(random, 1, 4) for _ in range(2)] for _ in range(100)]],
        [17, make_shifted_group(17, [Between(random, 1, 17) for _ in range(20)], 15) + make_shifted_group(17, [Between(random, 1, 17) for _ in range(20)], 10)],
        [100, [[Between(random, 1, 100)] for _ in range(50)] + make_shifted_group(100, [1, 50, 99, 2], 20)],
        [10**9, [[1, 2, 3, 4], [1, 2, 3, 5], [10**9, 1, 2, 3], [500, 501, 502, 503]]],
        [7, make_shifted_group(7, [1, 1, 1, 1], 12) + make_shifted_group(7, [1, 2, 1, 2], 12)],
        [13, [[Between(random, 1, 13) for _ in range(Between(random, 1, 5))] for _ in range(200)]],
        [10**6, [[1, 10**6] * 5, [5, 4] * 5, [2, 1] * 5, [1, 2] * 5]],
        [10**9, [[Between(random, 1, 10**9) for _ in range(5)] for _ in range(2000)]],
        [10**9, make_shifted_group(10**9, [Between(random, 1, 10**9) for _ in range(50)], 100) + [[Between(random, 1, 10**9) for _ in range(50)] for _ in range(100)]],
    ]
    return Calls(cases)
