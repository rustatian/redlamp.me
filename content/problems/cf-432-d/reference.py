import sys


def solve() -> None:
    s = sys.stdin.read().strip()
    n = len(s)
    pi = [0] * n
    j = 0
    for i in range(1, n):
        while j > 0 and s[i] != s[j]:
            j = pi[j - 1]
        if s[i] == s[j]:
            j += 1
        pi[i] = j

    cnt = [0] + [1] * n
    for length in range(n, 0, -1):
        cnt[pi[length - 1]] += cnt[length]

    borders = []
    cur = n
    while cur > 0:
        borders.append(cur)
        cur = pi[cur - 1]
    borders.reverse()

    out = [str(len(borders))]
    for length in borders:
        out.append(f"{length} {cnt[length]}")
    sys.stdout.write("\n".join(out) + "\n")


solve()
