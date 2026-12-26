def validate(raw_input: str) -> None:
    from constraints import CheckTree, Need, Reader
    r = Reader(raw_input)
    vertices = 0
    for _ in range(r.Int(1, 250)):
        n = r.Int(2, 100_000)
        vertices += n
        Need(vertices <= 200_000)
        for _ in range(n):
            lo = r.Int(1, 1_000_000_000)
            r.Int(lo, 1_000_000_000)
        edges = [(r.Int(1, n), r.Int(1, n)) for _ in range(n - 1)]
        CheckTree(n, edges, 1)
    r.End()


if __name__ == "__main__":
    import sys


    def solve_case(read):
        n = int(read())
        bounds = [(0, 0)]
        for _ in range(n):
            bounds.append(tuple(map(int, read().split())))

        neighbors = [[] for _ in range(n + 1)]
        for _ in range(n - 1):
            u, v = map(int, read().split())
            neighbors[u].append(v)
            neighbors[v].append(u)

        parent = [0] * (n + 1)
        order = [1]
        for v in order:
            for c in neighbors[v]:
                if c != parent[v]:
                    parent[c] = v
                    order.append(c)

        dp = [(0, 0)] * (n + 1)
        for v in reversed(order):
            left, right = bounds[v]
            best_left = best_right = 0
            for c in neighbors[v]:
                if c == parent[v]:
                    continue
                low, high = bounds[c]
                at_low, at_high = dp[c]
                best_left += max(at_low + abs(left - low), at_high + abs(left - high))
                best_right += max(at_low + abs(right - low), at_high + abs(right - high))
            dp[v] = best_left, best_right

        return max(dp[1])


    read = sys.stdin.buffer.readline
    answers = [str(solve_case(read)) for _ in range(int(read()))]
    print("\n".join(answers))
