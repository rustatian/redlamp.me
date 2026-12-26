import sys


def solve():
    data = sys.stdin.buffer.read().split()
    n = int(data[0])
    m = int(data[1])

    adj = [[] for _ in range(n + 1)]
    deg = [0] * (n + 1)
    idx = 2
    for _ in range(m):
        a = int(data[idx])
        b = int(data[idx + 1])
        idx += 2
        adj[a].append(b)
        adj[b].append(a)
        deg[a] += 1
        deg[b] += 1

    layer = [u for u in range(1, n + 1) if deg[u] == 1]
    groups = 0
    while layer:
        groups += 1
        touched = []
        for u in layer:
            deg[u] = 0
            for v in adj[u]:
                if deg[v] > 0:
                    deg[v] -= 1
                    if deg[v] == 1:
                        touched.append(v)
        # Keep only students whose neighbor count is still 1 after the wave
        layer = [v for v in touched if deg[v] == 1]

    print(groups)


if __name__ == "__main__":
    solve()
