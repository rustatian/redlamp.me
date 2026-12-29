import math
import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    t = data[0]
    idx = 1
    out = []
    for _ in range(t):
        m = data[idx]
        idx += 1
        has_one = False
        all_one = True
        for i in range(idx, idx + m):
            if data[i] == 1:
                has_one = True
            else:
                all_one = False
        if has_one:
            out.append("0" if all_one else "-1")
            idx += m
            continue

        base = -1
        cnt = [0, 0, 0, 0, 0]
        ok = True
        for i in range(idx, idx + m):
            x = data[i]
            e = 0
            while True:
                r = math.isqrt(x)
                if r * r == x:
                    x = r
                    e += 1
                else:
                    break
            if base == -1:
                base = x
            elif base != x:
                ok = False
                break
            cnt[e] += 1
        idx += m

        if not ok:
            out.append("-1")
        else:
            best = min(
                sum(c * abs(e - target) for e, c in enumerate(cnt))
                for target in range(5)
            )
            out.append(str(best))
    sys.stdout.write("\n".join(out) + "\n")


solve()
