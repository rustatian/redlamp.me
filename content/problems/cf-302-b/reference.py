import sys


def solve() -> None:
    data = sys.stdin.buffer.read().split()
    n = int(data[0])
    m = int(data[1])

    ends = [0] * n
    total = 0
    pos = 2
    for i in range(n):
        c = int(data[pos])
        t = int(data[pos + 1])
        pos += 2
        total += c * t
        ends[i] = total

    out = []
    for _ in range(m):
        v = int(data[pos])
        pos += 1
        lo = 0
        hi = n - 1
        while lo < hi:
            mid = (lo + hi) // 2
            if ends[mid] < v:
                lo = mid + 1
            else:
                hi = mid
        out.append(str(lo + 1))

    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
