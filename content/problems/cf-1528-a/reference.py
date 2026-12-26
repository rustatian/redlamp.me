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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32, Tests
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def chain_with_leaves(n: int) -> list[int]:
        m = (n + 1) // 2
        return [v - 1 if v < m else v - m for v in range(n)]

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def star(n: int, center: int) -> list[list[int]]:
        edges = [[center, v] for v in range(1, n + 1) if v != center]
        return shuffle_edges(edges, True)

    def segment_test(edges: list[list[int]], segment_fn) -> str:
        n = len(edges) + 1
        parts = [f"{n}\n"]
        for _ in range(n):
            lo, hi = segment_fn()
            parts.append(f"{lo} {hi}\n")
        parts.extend(f"{e[0]} {e[1]}\n" for e in edges)
        return "".join(parts)

    def segment(most: int):
        def draw() -> tuple[int, int]:
            lo = Between(random, 1, most)
            return lo, Between(random, lo, most)

        return draw

    def point() -> tuple[int, int]:
        x = Between(random, 1, 1_000_000_000)
        return x, x

    same = point()

    def random_tree(n: int) -> list[list[int]]:
        return tree(random_shape(n), 1, False)

    return [
        Tests([segment_test(tree(path_shape(2), 1, False), lambda: same)]),
        Tests([segment_test(tree(path_shape(2), 1, False), lambda: (1, 1_000_000_000))]),
        Tests([segment_test(star(4, Between(random, 1, 4)), segment(100))]),
        Tests([segment_test(tree(path_shape(3), 1, False), segment(100))]),
        Tests([segment_test(random_tree(Between(random, 2, 20)), segment(20)) for _ in range(250)]),
        *(
            Tests([segment_test(random_tree(Between(random, 10, 5000)), segment(1_000_000_000)) for _ in range(10)])
            for _ in range(3)
        ),
        Tests([
            segment_test(tree(path_shape(30000), 1, True), segment(1_000_000_000)),
            segment_test(random_tree(30000), segment(1_000_000_000)),
        ]),
        Tests([segment_test(star(60000, 1), segment(1_000_000_000))]),
        Tests([segment_test(tree(chain_with_leaves(60000), 1, True), segment(1_000_000_000))]),
        Tests([segment_test(random_tree(30000), point) for _ in range(2)]),
    ]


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
