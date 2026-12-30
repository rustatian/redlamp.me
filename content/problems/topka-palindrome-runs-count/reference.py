import sys

MOD = 10**9 + 7


def main() -> None:
    data = sys.stdin.read().split()
    t = int(data[0])
    words = data[1 : t + 1]
    max_half = max(len(w) // 2 for w in words)
    fact = [1] * (max_half + 1)
    for i in range(1, max_half + 1):
        fact[i] = fact[i - 1] * i % MOD
    inv_fact = [1] * (max_half + 1)
    inv_fact[max_half] = pow(fact[max_half], MOD - 2, MOD)
    for i in range(max_half, 0, -1):
        inv_fact[i - 1] = inv_fact[i] * i % MOD

    out = []
    for w in words:
        cnt = [0] * 26
        for ch in w:
            cnt[ord(ch) - 97] += 1
        odds = 0
        half_len = 0
        for c in cnt:
            if c & 1:
                odds += 1
            half_len += c // 2
        if odds > 1:
            out.append("0")
            continue
        ans = fact[half_len]
        for c in cnt:
            ans = ans * inv_fact[c // 2] % MOD
        out.append(str(ans))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import LOWER, Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 20)
    total = 0
    for _ in range(t):
        s = r.Word(LOWER, 1, 100_000)
        total += len(s)
    Need(total <= 200_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32, RandomText

    random = Mulberry32(seed)

    def pack(words: list[str]) -> str:
        return Lines([str(len(words))] + words)

    def make_pal_input(half_len: int, alpha: str, extra: str = "") -> str:
        half = RandomText(random, half_len, alpha)
        return half + extra + half

    return [
        pack(["z"]),
        pack(["ab", "aa", "aba", "abc", "aabbcc", "aabbccd"]),
        pack(["a" * 100_000, "b" * 99_999]),
        pack([make_pal_input(500, "abcde"), make_pal_input(500, "abcde", "f")]),
        pack([make_pal_input(1000, "abcdefghij", "z") for _ in range(5)]),
        pack([make_pal_input(20_000, "abcdefghijklmnopqrstuvwxyz")]),
        pack([RandomText(random, Between(random, 2, 10), "ab") for _ in range(20)]),
        pack(["a" * 10 + "b" * 10 + "c" * 10 + "d" * 10, "a" * 10 + "b" * 11 + "c" * 11]),
        pack([make_pal_input(50, "xy") + "z" + "w"]),
        pack([make_pal_input(5000, "abcd", "e") for _ in range(4)]),
        pack(["a" * 500 + "b" * 500 + "c", "a" * 501 + "b" * 501]),
        pack([make_pal_input(10, "abcdef") for _ in range(10)]),
    ]
