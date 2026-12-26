import sys


def solve() -> None:
    tokens = sys.stdin.buffer.read().decode("ascii").split()
    t = int(tokens[0])
    pos = 1
    out = []
    for _ in range(t):
        n = int(tokens[pos])
        m = int(tokens[pos + 1])
        pos += 2
        grid = tokens[pos : pos + n]
        pos += n

        total = 0
        layers = min(n, m) // 2
        for k in range(layers):
            top = k
            bottom = n - 1 - k
            left = k
            right = m - 1 - k
            parts = [grid[top][left : right + 1]]
            parts.extend(grid[r][right] for r in range(top + 1, bottom + 1))
            parts.append(grid[bottom][left:right][::-1])
            parts.extend(grid[r][left] for r in range(bottom - 1, top, -1))
            ring = "".join(parts)
            total += (ring + ring[:3]).count("1543")
        out.append(str(total))
    print("\n".join(out))


solve()
