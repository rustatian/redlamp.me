import sys


def solve():
    data = sys.stdin.read().split()
    if not data:
        return
    n = int(data[0])
    q = int(data[1])

    pos = [0] * 51
    colors = []
    for idx in range(n):
        color = int(data[2 + idx])
        if pos[color] == 0:
            pos[color] = idx + 1
            colors.append(color)

    out = []
    offset = 2 + n
    for j in range(q):
        target = int(data[offset + j])
        cur = pos[target]
        out.append(str(cur))
        for c in colors:
            if pos[c] < cur:
                pos[c] += 1
        pos[target] = 1

    sys.stdout.write(" ".join(out) + "\n")


solve()
