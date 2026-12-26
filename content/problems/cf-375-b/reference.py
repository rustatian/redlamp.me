import sys


def solve() -> None:
    tokens = sys.stdin.buffer.read().split()
    n = int(tokens[0])
    m = int(tokens[1])
    raw = b"".join(tokens[2 : 2 + n])
    one_code = ord("1")
    run = [0] * n
    best = 0

    for j in range(m):
        col = raw[j::m]
        cnt = [0] * (j + 2)
        max_r = 0
        for i, ch in enumerate(col):
            if ch == one_code:
                v = run[i] + 1
                run[i] = v
                cnt[v] += 1
                if v > max_r:
                    max_r = v
            else:
                run[i] = 0

        rows_ok = 0
        for w in range(max_r, 0, -1):
            if w * n <= best:
                break
            c = cnt[w]
            if c:
                rows_ok += c
                area = w * rows_ok
                if area > best:
                    best = area

    print(best)


solve()
