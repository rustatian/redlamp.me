import sys


def solve() -> None:
    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    rem = (0, 2, 6, 14)
    out = []
    for i in range(1, t + 1):
        x = int(data[i])
        if x == 1:
            out.append("1")
        else:
            k = x - 2
            out.append(str(2 + 20 * (k // 4) + rem[k & 3]))
    sys.stdout.write("\n".join(out) + "\n")


solve()
