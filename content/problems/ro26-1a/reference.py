import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    q = data[0]
    idx = 1
    out = []
    for _ in range(q):
        h = data[idx]
        w = data[idx + 1]
        idx += 2
        grid = []
        rsum = [0] * h
        csum = [0] * w
        total = 0
        for r in range(h):
            row = data[idx:idx + w]
            idx += w
            grid.append(row)
            s = sum(row)
            rsum[r] = s
            total += s
            for c, val in enumerate(row):
                csum[c] += val
        if h != w:
            if total == 0:
                out.append("YES\n1 1\n1 1")
            else:
                out.append("NO")
            continue
        if total % h != 0:
            out.append("NO")
            continue
        target = total // h
        bad_r = [r for r in range(h) if rsum[r] != target]
        bad_c = [c for c in range(w) if csum[c] != target]
        nr, nc = len(bad_r), len(bad_c)
        if nr == 0 and nc == 0:
            out.append("YES\n1 1\n1 1")
        elif nr == 2 and nc == 2:
            r1, r2 = bad_r
            c1, c2 = bad_c
            dr1, dr2 = rsum[r1] - target, rsum[r2] - target
            dc1, dc2 = csum[c1] - target, csum[c2] - target
            if dr1 == -dr2 == dc1 == -dc2 and grid[r1][c1] - grid[r2][c2] == dr1:
                out.append(f"YES\n{r1 + 1} {c1 + 1}\n{r2 + 1} {c2 + 1}")
            elif dr1 == -dr2 == dc2 == -dc1 and grid[r1][c2] - grid[r2][c1] == dr1:
                out.append(f"YES\n{r1 + 1} {c2 + 1}\n{r2 + 1} {c1 + 1}")
            else:
                out.append("NO")
        elif nr == 2 and nc == 0:
            r1, r2 = bad_r
            dr = rsum[r1] - target
            found = -1
            if dr == -(rsum[r2] - target):
                for c in range(w):
                    if grid[r1][c] - grid[r2][c] == dr:
                        found = c
                        break
            if found != -1:
                out.append(f"YES\n{r1 + 1} {found + 1}\n{r2 + 1} {found + 1}")
            else:
                out.append("NO")
        elif nr == 0 and nc == 2:
            c1, c2 = bad_c
            dc = csum[c1] - target
            found = -1
            if dc == -(csum[c2] - target):
                for r in range(h):
                    if grid[r][c1] - grid[r][c2] == dc:
                        found = r
                        break
            if found != -1:
                out.append(f"YES\n{found + 1} {c1 + 1}\n{found + 1} {c2 + 1}")
            else:
                out.append("NO")
        else:
            out.append("NO")
    sys.stdout.write("\n".join(out) + "\n")


solve()
