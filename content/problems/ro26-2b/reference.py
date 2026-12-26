import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    q = data[0]
    idx = 1
    out = []
    for _ in range(q):
        k = data[idx]
        idx += 1
        buckets = [[] for _ in range(k + 1)]
        for node in range(k):
            xi = data[idx]
            idx += 1
            for _ in range(xi):
                p = data[idx]
                idx += 1
                buckets[p].append(node)
        parent = list(range(k))
        size = [1] * k
        merges = 0
        cost = 0
        for p in range(1, k + 1):
            group = buckets[p]
            if len(group) < 2:
                continue
            r0 = group[0]
            while parent[r0] != r0:
                parent[r0] = parent[parent[r0]]
                r0 = parent[r0]
            for v in group[1:]:
                rv = v
                while parent[rv] != rv:
                    parent[rv] = parent[parent[rv]]
                    rv = parent[rv]
                if r0 != rv:
                    if size[r0] < size[rv]:
                        r0, rv = rv, r0
                    parent[rv] = r0
                    size[r0] += size[rv]
                    merges += 1
                    cost += p
            if merges == k - 1:
                break
        if merges == k - 1:
            out.append(str(cost))
        else:
            out.append("-1")
    sys.stdout.write("\n".join(out) + "\n")


solve()
