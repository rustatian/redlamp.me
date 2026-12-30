import sys


def main() -> None:
    data = sys.stdin.read().split()
    a = int(data[0])
    p = int(data[1])
    s = data[2]
    n = len(s)
    num_cols = n - (a - 1) * p
    col_cost = [0] * num_cols
    for pos in range(num_cols):
        cnt: dict[str, int] = {}
        best = 0
        for r in range(a):
            ch = s[pos + r * p]
            v = cnt.get(ch, 0) + 1
            cnt[ch] = v
            if v > best:
                best = v
        col_cost[pos] = a - best

    win = sum(col_cost[:p])
    ans = win
    for l in range(1, n - a * p + 1):
        win += col_cost[l + p - 1] - col_cost[l - 1]
        if win < ans:
            ans = win
    sys.stdout.write(f"{ans}\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import LOWER, Need, Reader

    r = Reader(raw_input)
    a = r.Int(2, 5000)
    p = r.Int(1, 5000)
    s = r.Word(LOWER, 2, 5000)
    Need(a * p <= len(s))
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)
    alpha = "abcdefghijklmnopqrstuvwxyz"

    def pack(a: int, p: int, s: str) -> str:
        return Lines([f"{a} {p}", s])

    return [
        pack(2, 1250, "".join(alpha[Between(random, 0, 3)] for _ in range(5000))),
        pack(2, 1, "aa"),
        pack(3, 1, "abbb"),
        pack(2, 3, "abcdef"),
        pack(2, 3, "xyzabcabc"),
        pack(3, 2, "zzabacbb"),
        pack(5, 4, "".join(alpha[Between(random, 0, 2)] for _ in range(80))),
        pack(2, 50, "".join(alpha[Between(random, 0, 3)] for _ in range(5000))),
        pack(10, 10, "".join(alpha[Between(random, 0, 4)] for _ in range(5000))),
        pack(50, 50, "".join(alpha[Between(random, 0, 4)] for _ in range(5000))),
        pack(3, 1000, "".join(alpha[Between(random, 0, 2)] for _ in range(5000))),
    ]
