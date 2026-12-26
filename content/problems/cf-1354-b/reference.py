import sys


def solve() -> None:
    data = sys.stdin.buffer.read().split()
    if not data:
        return
    t = int(data[0])
    base = ord("1")
    out = []

    for idx in range(1, t + 1):
        s = data[idx]
        n = len(s)
        last = [-1, -1, -1]
        ans = n + 1

        for r, b in enumerate(s):
            last[b - base] = r
            l = min(last)
            if l != -1:
                cur = r - l + 1
                if cur < ans:
                    ans = cur

        out.append("0" if ans > n else str(ans))

    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
