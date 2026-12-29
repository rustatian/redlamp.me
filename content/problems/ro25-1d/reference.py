import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n = data[0]
    cost = data[1 : 1 + n]
    idx = 1 + n

    adj: list[list[int]] = [[] for _ in range(n + 1)]
    for _ in range(n - 1):
        u = data[idx]
        v = data[idx + 1]
        idx += 2
        adj[u].append(v)
        adj[v].append(u)

    q_cnt = data[idx]
    idx += 1
    ans = [0] * q_cnt
    q_at: list[list[tuple[int, int]]] = [[] for _ in range(n + 1)]
    for qi in range(q_cnt):
        v = data[idx]
        x = data[idx + 1]
        idx += 2
        ans[qi] = cost[v - 1]
        q_at[v].append((x, qi))

    removed = [False] * (n + 1)
    parent = [0] * (n + 1)
    sub = [0] * (n + 1)
    neg_inf = -(10**18)

    comp_stack = [1]
    while comp_stack:
        root = comp_stack.pop()
        if removed[root]:
            continue

        order = [root]
        parent[root] = 0
        pos = 0
        while pos < len(order):
            u = order[pos]
            pos += 1
            pu = parent[u]
            for nb in adj[u]:
                if nb != pu and not removed[nb]:
                    parent[nb] = u
                    order.append(nb)

        comp_size = len(order)
        if comp_size == 1:
            removed[root] = True
            continue

        for u in order:
            sub[u] = 1
        for i in range(comp_size - 1, 0, -1):
            u = order[i]
            sub[parent[u]] += sub[u]

        half = comp_size >> 1
        centroid = root
        for u in order:
            if comp_size - sub[u] > half:
                continue
            ok = True
            pu = parent[u]
            for nb in adj[u]:
                if nb != pu and not removed[nb] and sub[nb] > half:
                    ok = False
                    break
            if ok:
                centroid = u
                break

        c_cost = cost[centroid - 1]
        branches: list[list[tuple[int, int, int]]] = []
        branch_roots: list[int] = []
        max_depth = 0

        for nb in adj[centroid]:
            if removed[nb]:
                continue
            branch_roots.append(nb)
            nodes: list[tuple[int, int, int]] = []
            st = [(nb, centroid, 1, cost[nb - 1])]
            while st:
                u, pu, d, s_u = st.pop()
                nodes.append((u, d, s_u))
                if d > max_depth:
                    max_depth = d
                for nxt in adj[u]:
                    if nxt != pu and not removed[nxt]:
                        st.append((nxt, u, d + 1, s_u + cost[nxt - 1]))
            branches.append(nodes)

        top1_val = [neg_inf] * (max_depth + 1)
        top1_br = [-2] * (max_depth + 1)
        top2_val = [neg_inf] * (max_depth + 1)
        top2_br = [-2] * (max_depth + 1)
        top1_val[0] = 0
        top1_br[0] = -1

        for b_idx, nodes in enumerate(branches):
            for _, d, s_u in nodes:
                if s_u > top1_val[d]:
                    if top1_br[d] != b_idx:
                        top2_val[d] = top1_val[d]
                        top2_br[d] = top1_br[d]
                        top1_br[d] = b_idx
                    top1_val[d] = s_u
                elif top1_br[d] != b_idx and s_u > top2_val[d]:
                    top2_val[d] = s_u
                    top2_br[d] = b_idx

        b1_val = [neg_inf] * (max_depth + 1)
        b1_br = [-2] * (max_depth + 1)
        b2_val = [neg_inf] * (max_depth + 1)
        b2_br = [-2] * (max_depth + 1)
        cur1_v, cur1_b = 0, -1
        cur2_v, cur2_b = neg_inf, -2
        b1_val[0], b1_br[0] = cur1_v, cur1_b
        b2_val[0], b2_br[0] = cur2_v, cur2_b

        for d in range(1, max_depth + 1):
            for tv, tb in ((top1_val[d], top1_br[d]), (top2_val[d], top2_br[d])):
                if tb == -2:
                    continue
                if tb == cur1_b:
                    if tv > cur1_v:
                        cur1_v = tv
                elif tv > cur1_v:
                    cur2_v, cur2_b = cur1_v, cur1_b
                    cur1_v, cur1_b = tv, tb
                elif tb == cur2_b:
                    if tv > cur2_v:
                        cur2_v = tv
                elif tv > cur2_v:
                    cur2_v, cur2_b = tv, tb
            b1_val[d], b1_br[d] = cur1_v, cur1_b
            b2_val[d], b2_br[d] = cur2_v, cur2_b

        for x, qi in q_at[centroid]:
            lim = x - 1
            if lim > max_depth:
                lim = max_depth
            cand = c_cost + b1_val[lim]
            if cand > ans[qi]:
                ans[qi] = cand

        for b_idx, nodes in enumerate(branches):
            for u, d, s_u in nodes:
                qu = q_at[u]
                if not qu:
                    continue
                base = s_u + c_cost
                for x, qi in qu:
                    lim = x - d - 1
                    if lim < 0:
                        continue
                    if lim > max_depth:
                        lim = max_depth
                    other = b2_val[lim] if b1_br[lim] == b_idx else b1_val[lim]
                    cand = base + other
                    if cand > ans[qi]:
                        ans[qi] = cand

        removed[centroid] = True
        for nb in branch_roots:
            comp_stack.append(nb)

    sys.stdout.write("\n".join(str(x) for x in ans) + "\n")


solve()
