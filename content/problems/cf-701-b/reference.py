import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, m = data[0], data[1]
    used_row = bytearray(n + 1)
    used_col = bytearray(n + 1)
    free_rows = n
    free_cols = n
    out = []
    pos = 2
    for _ in range(m):
        x = data[pos]
        y = data[pos + 1]
        pos += 2
        if not used_row[x]:
            used_row[x] = 1
            free_rows -= 1
        if not used_col[y]:
            used_col[y] = 1
            free_cols -= 1
        out.append(str(free_rows * free_cols))
    print(" ".join(out))


solve()
