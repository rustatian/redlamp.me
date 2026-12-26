def validate(raw_input: str) -> None:
    from constraints import DIGITS, Need, Reader

    r = Reader(raw_input)
    sum_n = 0
    for _ in range(r.Int(1, 1000)):
        n = r.Int(1, 100_000)
        sum_n += n
        Need(sum_n <= 100_000)
        a = r.Word(DIGITS, 1)
        Need(len(a) == n)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, From, Mulberry32, RandomText, Tests

    random = Mulberry32(seed)

    def digits(n: int, hi: int) -> str:
        return f"{n}\n{RandomText(random, n, '0123456789'[: hi + 1])}\n"

    def make_medium(i: int) -> str:
        hi = 9 if i % 2 == 0 else 2
        return Tests(
            From(
                Between(random, 1, 5),
                lambda _: digits(Between(random, 1, 30), hi),
            )
        )

    # 10^5 ones produce the largest answer 5,000,050,000.
    return [
        "1\n1\n1\n",
        "1\n1\n0\n",
        "1\n1\n9\n",
        "1\n100000\n" + ("1" * 100_000) + "\n",
        "1\n100000\n" + ("0" * 100_000) + "\n",
        Tests(From(1000, lambda _: digits(100, 2))),
        *From(4, make_medium),
        Tests([digits(100_000, 2)]),
        Tests([digits(100_000, 9)]),
    ]


if __name__ == "__main__":
    import sys

    input = sys.stdin.readline

    t = int(input())
    out = []
    for _ in range(t):
        n = int(input())
        digits = input().strip()
        cnt = {0: 1}  # cnt[s] - сколько раз уже встретился префикс s; до цикла это префикс 0 на позиции 0
        s = 0
        ans = 0
        for c in digits:
            s += int(c) - 1
            ans += cnt.get(s, 0)  # каждый более ранний префикс s даёт один хороший Subarray
            cnt[s] = cnt.get(s, 0) + 1
        out.append(str(ans))
    print("\n".join(out))
