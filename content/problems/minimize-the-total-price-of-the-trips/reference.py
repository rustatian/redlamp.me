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
