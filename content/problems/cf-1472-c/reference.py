import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    t = data[0]
    pos = 1
    out = []

    for _ in range(t):
        n = data[pos]
        pos += 1
        a = data[pos : pos + n]
        pos += n

        best = a[:]
        for i in range(n):
            nxt = i + a[i]
            if nxt < n and best[i] + a[nxt] > best[nxt]:
                best[nxt] = best[i] + a[nxt]

        out.append(str(max(best)))

    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
