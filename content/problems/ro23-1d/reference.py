import math
import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    t = data[0]
    u = data[1]

    if u == 1:
        out: list[str] = []
        for i in range(t):
            n = data[2 + i]
            h = math.isqrt(n)
            if h * h == n:
                rows, cols = h, h
            elif h * (h + 1) >= n:
                rows, cols = h, h + 1
            else:
                rows, cols = h + 1, h + 1
            out.append(f"{rows} {cols}")
            full_rows, rem = divmod(n, cols)
            full_line = "#" * cols
            for _ in range(full_rows):
                out.append(full_line)
            if rem > 0:
                out.append("#" * rem + "." * (cols - rem))
        sys.stdout.write("\n".join(out) + "\n")
        return

    mod = data[2]
    queries = data[3:3 + t]
    max_n = max(queries)
    max_d = math.isqrt(max_n) + 1

    p4 = [0] * (max_d + 1)
    p4[0] = 1
    for k in range(1, max_d + 1):
        for _ in range(4):
            for s in range(k, max_d + 1):
                val = p4[s] + p4[s - k]
                p4[s] = val - mod if val >= mod else val

    out = []
    for n in queries:
        h = math.isqrt(n)
        if h * h == n:
            half = 2 * h
        elif h * (h + 1) >= n:
            half = 2 * h + 1
        else:
            half = 2 * h + 2
        a = half // 2
        b = half - a
        ways = 0
        while a >= 1 and a * b >= n:
            c = p4[a * b - n]
            if a == b:
                ways += c
            else:
                ways += c + c
            a -= 1
            b += 1
        out.append(f"{2 * half} {ways % mod}")
    sys.stdout.write("\n".join(out) + "\n")


solve()
