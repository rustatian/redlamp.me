def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 200_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(1, n)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Tests

    random = Mulberry32(seed)

    def good_subarrays(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    out = [
        "1\n1\n1\n",
        "1\n2\n1 1\n",
        "1\n2\n2 2\n",
        "1\n3\n3 2 1\n",
    ]
    for _ in range(4):
        blocks: list[str] = []
        for _ in range(100):
            n = Between(random, 1, 40)
            blocks.append(good_subarrays(List(random, n, 1, n)))
        out.append(Tests(blocks))
    # Extending each start right while the window is good takes about 2 * 10^10 steps on the first input.
    out.extend([
        Tests([good_subarrays([200_000] * 200_000)]),
        Tests([good_subarrays(List(random, 200_000, 1, 200_000))]),
        Tests(["1\n1\n"] * 200_000),
        Tests([good_subarrays(List(random, 200_000, 1, 50))]),
    ])
    return out


if __name__ == "__main__":
    import sys

    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    pos = 1
    out = []
    for _ in range(t):
        n = int(data[pos])
        l = 1
        ans = 0
        for r in range(1, n + 1):
            a = int(data[pos + r])
            l = max(l, r - a + 1)  # a_r стоит на месте r - l + 1, и нужно a_r >= r - l + 1
            ans += r - l + 1
        pos += n + 1
        out.append(str(ans))
    print("\n".join(out))
