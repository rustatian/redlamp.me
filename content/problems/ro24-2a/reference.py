import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    t = data[0]
    idx = 1
    out = []
    for _ in range(t):
        n = data[idx]
        m = data[idx + 1]
        idx += 2
        a = data[idx:idx + n]
        idx += n
        b = data[idx:idx + m]
        idx += m

        if n % m != 0:
            out.append(":(")
            continue

        pos = [0] * (m + 1)
        for j, val in enumerate(b):
            pos[val] = j

        cnt = [0] * m
        ok = True
        for val in a:
            x = pos[val]
            if x == 0:
                cnt[0] += 1
            elif cnt[x - 1] > cnt[x]:
                cnt[x] += 1
            else:
                ok = False
                break

        if ok and cnt[0] == cnt[m - 1]:
            out.append(":)")
        else:
            out.append(":(")

    sys.stdout.write("\n".join(out) + "\n")


solve()
