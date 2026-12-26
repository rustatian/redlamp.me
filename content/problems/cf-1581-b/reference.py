import sys


def solve():
    data = sys.stdin.buffer.read().split()
    if not data:
        return
    t = int(data[0])
    out = []
    pos = 1
    for _ in range(t):
        n = int(data[pos])
        m = int(data[pos + 1])
        k = int(data[pos + 2])
        pos += 3

        max_edges = n * (n - 1) // 2
        if m < n - 1 or m > max_edges:
            out.append("NO")
            continue

        if n == 1:
            min_diam = 0
        elif m == max_edges:
            min_diam = 1
        else:
            min_diam = 2

        out.append("YES" if min_diam < k - 1 else "NO")

    sys.stdout.write("\n".join(out) + "\n")


solve()
