import sys


def solve() -> None:
    tokens = sys.stdin.read().split()
    k = int(tokens[0])
    s = tokens[1]

    cnt_a = s.count("a")
    cnt_b = s.count("b")
    cnt_c = k - cnt_a - cnt_b
    odds = [ch for ch, c in (("a", cnt_a), ("b", cnt_b), ("c", cnt_c)) if c & 1]
    if len(odds) > 1:
        print(-1)
        return

    half = k // 2
    mismatches = 0
    for i in range(half):
        if s[i] != s[k - 1 - i]:
            mismatches += 1

    if (k & 1) and s[half] != odds[0]:
        print(mismatches // 2 + 1)
    else:
        print((mismatches + 1) // 2)


solve()
