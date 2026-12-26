import sys


def solve():
    data = sys.stdin.buffer.read().split()
    if not data:
        return
    t = int(data[0])
    pos = 1
    out = []

    for _ in range(t):
        n = int(data[pos])
        pos += 1
        cnt = {}
        ans = 0
        for i in range(n):
            x = int(data[pos + i])
            d = x - i
            c = cnt.get(d, 0)
            ans += c
            cnt[d] = c + 1
        pos += n
        out.append(str(ans))

    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
