def validate(raw_input: str) -> None:
    from constraints import LOWER, Need, Reader
    r = Reader(raw_input)
    s = r.Word(LOWER, 1)
    n = len(s)
    Need(1 <= n <= 100_000)
    q = r.Int(1, 100_000)
    queries2 = 0
    for _ in range(q):
        tp = r.Int(1, 2)
        if tp == 1:
            r.Int(1, n)
            r.Word(LOWER, 1, 1)
        else:
            lo = r.Int(1, n)
            r.Int(lo, n)
            queries2 += 1
    Need(queries2 >= 1)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32, RandomText
    random = Mulberry32(seed)
    alphabet = "abcdefghijklmnopqrstuvwxyz"
    out = [
        "a\n2\n2 1 1\n1 1 z\n",
        "abcdefghijklmnopqrstuvwxyz\n3\n2 1 26\n1 1 b\n2 1 26\n",
        "zzzzz\n4\n2 1 5\n1 3 a\n2 2 4\n2 1 5\n",
        "abacabadabacaba\n5\n2 1 15\n1 8 a\n2 1 15\n1 4 c\n2 1 7\n",
    ]
    for n, q in ((15, 25), (80, 120), (300, 400), (1000, 1000), (2500, 2000), (4000, 2500)):
        parts = [f"{RandomText(random, n, alphabet)}\n{q}\n"]
        for i in range(q):
            if i == q - 1 or Between(random, 0, 1) == 0:
                left = Between(random, 1, n)
                right = Between(random, left, n)
                parts.append(f"2 {left} {right}\n")
            else:
                pos = Between(random, 1, n)
                ch = alphabet[Between(random, 0, 25)]
                parts.append(f"1 {pos} {ch}\n")
        out.append("".join(parts))
    return out


if __name__ == "__main__":
    import sys
    from math import isqrt


    def solve() -> None:
        data = sys.stdin.read().split()
        s = data[0]
        n = len(s)
        b = max(1, isqrt(n))
        base = ord("a")
        bits = [1 << (ord(ch) - base) for ch in s]
        num_blocks = (n + b - 1) // b
        b_mask = [0] * num_blocks
        for i, bit in enumerate(bits):
            b_mask[i // b] |= bit

        q = int(data[1])
        pos = 2
        out = []
        for _ in range(q):
            tp = data[pos]
            if tp == "1":
                idx = int(data[pos + 1]) - 1
                ch = data[pos + 2]
                pos += 3
                new_bit = 1 << (ord(ch) - base)
                if bits[idx] != new_bit:
                    bits[idx] = new_bit
                    blk = idx // b
                    start = blk * b
                    end = min(n, start + b)
                    m = 0
                    for j in range(start, end):
                        m |= bits[j]
                    b_mask[blk] = m
            else:
                lo = int(data[pos + 1]) - 1
                hi = int(data[pos + 2]) - 1
                pos += 3
                bl, br = lo // b, hi // b
                m = 0
                if bl == br:
                    for j in range(lo, hi + 1):
                        m |= bits[j]
                else:
                    for j in range(lo, (bl + 1) * b):
                        m |= bits[j]
                    for blk in range(bl + 1, br):
                        m |= b_mask[blk]
                    for j in range(br * b, hi + 1):
                        m |= bits[j]
                out.append(str(m.bit_count()))
        sys.stdout.write("\n".join(out) + "\n")


    solve()
