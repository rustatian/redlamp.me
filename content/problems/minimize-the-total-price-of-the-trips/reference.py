from collections import deque


class Solution:
    def minimumTotalPrice(
        self,
        n: int,
        edges: list[list[int]],
        price: list[int],
        trips: list[list[int]],
    ) -> int:
        adj = [[] for _ in range(n)]
        for u, v in edges:
            adj[u].append(v)
            adj[v].append(u)

        cnt = [0] * n
        for start, end in trips:
            par = [-1] * n
            seen = [False] * n
            seen[start] = True
            q = deque([start])
            while q:
                u = q.popleft()
                if u == end:
                    break
                for nxt in adj[u]:
                    if not seen[nxt]:
                        seen[nxt] = True
                        par[nxt] = u
                        q.append(nxt)
            cur = end
            while cur != -1:
                cnt[cur] += 1
                cur = par[cur]

        parent = [-1] * n
        order = [0]
        for u in order:
            for nxt in adj[u]:
                if nxt != parent[u]:
                    parent[nxt] = u
                    order.append(nxt)

        full = [cnt[i] * price[i] for i in range(n)]
        half = [cnt[i] * (price[i] // 2) for i in range(n)]
        for v in reversed(order):
            p = parent[v]
            if p != -1:
                full[p] += min(full[v], half[v])
                half[p] += full[v]
        return min(full[0], half[0])


def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, Ints, Need, Pairs, parse_call_args
    args = parse_call_args(raw_input, 4)
    n = Int(args[0], 1, 50)
    edges = EdgePairs(args[1], n - 1, 0, n - 1)
    CheckTree(n, edges, 0)
    price = Ints(args[2], n, n, 2, 1_000)
    for p in price:
        Need(p % 2 == 0)
    Pairs(args[3], 1, 100, 0, n - 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def star_shape(n: int) -> list[int]:
        return [min(v, 1) - 1 for v in range(n)]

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

    def make_case(parent: list[int], m: int) -> list[object]:
        n = len(parent)
        edges = tree(parent, 0, False)
        price = [2 * Between(random, 1, 500) for _ in range(n)]
        trips = [[Between(random, 0, n - 1), Between(random, 0, n - 1)] for _ in range(m)]
        return [n, edges, price, trips]

    return Calls([
        [1, [], [2], [[0, 0]]],
        [2, [[0, 1]], [2, 2], [[0, 0]]],
        [4, [[0, 1], [1, 2], [1, 3]], [2, 2, 10, 6], [[0, 3], [2, 1], [2, 3]]],
        make_case(path_shape(6), 10),
        make_case(star_shape(8), 15),
        make_case(random_shape(12), 20),
        make_case(random_shape(20), 40),
        make_case(path_shape(35), 60),
        make_case(star_shape(50), 100),
        make_case(random_shape(50), 100),
        make_case(chain_with_leaves(50), 100),
    ])
