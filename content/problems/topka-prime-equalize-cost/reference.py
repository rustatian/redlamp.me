import math
import sys
from collections import defaultdict


def solve(a: list[int]) -> int:
    n = len(a)
    limit = max(a)
    spf = list(range(limit + 1))
    for p in range(2, math.isqrt(limit) + 1):
        if spf[p] == p:
            for m in range(p * p, limit + 1, p):
                if spf[m] == m:
                    spf[m] = p

    exps: dict[int, list[int]] = defaultdict(list)
    for x in a:
        while x > 1:
            p = spf[x]
            cnt = 0
            while x % p == 0:
                x //= p
                cnt += 1
            exps[p].append(cnt)

    ans = 0
    for vals in exps.values():
        k = len(vals)
        zeros = n - k
        if k * 2 <= n:
            ans += sum(vals)
        else:
            vals.sort()
            target = vals[n // 2 - zeros]
            ans += zeros * target + sum(abs(v - target) for v in vals)
    return ans


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    arr = [int(x) for x in data[1 : n + 1]]
    print(solve(arr))


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 50_000)
    for _ in range(n):
        r.Int(1, 200_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Lines, List, Mulberry32

    random = Mulberry32(seed)

    def pack(vals: list[int]) -> str:
        return Lines([str(len(vals)), Join(vals)])

    return [
        pack([1]),
        pack([199_999]),
        pack([1, 1, 1, 1, 131_072]),
        pack([2**17, 2**16, 2**15, 1, 1, 1, 2**17]),
        pack([6, 12, 18, 24, 30, 36, 42]),
        pack([199_999] * 500),
        pack(List(random, 1000, 1, 200)),
        pack([1 << Between(random, 0, 17) for _ in range(20_000)]),
        pack([2 * 3 * 5 * 7 * Between(random, 1, 900) for _ in range(30_000)]),
        pack(List(random, 50_000, 1, 200_000)),
    ]
