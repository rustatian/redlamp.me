class Solution:
    def coveredLengthAndPeak(self, segments: list[list[int]]) -> list[int]:
        events: list[tuple[int, int]] = []
        for l, r in segments:
            events.append((l, 0))
            events.append((r, 1))
        events.sort()
        active = 0
        prev_x = events[0][0]
        union_len = 0
        max_overlap = 0
        for x, kind in events:
            if active > 0:
                union_len += x - prev_x
            if kind == 0:
                active += 1
                if active > max_overlap:
                    max_overlap = active
            else:
                active -= 1
            prev_x = x
        return [union_len, max_overlap]


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    segs = args[0]
    Need(isinstance(segs, (list, tuple)) and 1 <= len(segs) <= 50_000)
    for seg in segs:
        Need(isinstance(seg, (list, tuple)) and len(seg) == 2)
        l = Int(seg[0], 0, 10**9)
        r = Int(seg[1], l, 10**9)
        Need(l <= r)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def rand_segs(count: int, hi: int) -> list[list[int]]:
        out: list[list[int]] = []
        for _ in range(count):
            a = Between(random, 0, hi)
            b = Between(random, a, hi)
            out.append([a, b])
        return out

    cases = [
        [[[0, 0]]],
        [[[0, 10**9]]],
        [[[i, i + 1] for i in range(100)]],
        [[[i, i + 2] for i in range(0, 200, 2)]],
        [[[0, 10**9]] * 100],
        [[[10, 20], [20, 20], [20, 30], [15, 25]]],
        [rand_segs(50, 20)],
        [rand_segs(500, 1000)],
        [rand_segs(5000, 10**9)],
        [rand_segs(20_000, 10**6)],
        [[[Between(random, 0, 100), 100] for _ in range(50)]],
        [[[0, 10**9], [1, 10**9 - 1], [100, 200], [200, 300]]],
    ]
    return Calls(cases)
