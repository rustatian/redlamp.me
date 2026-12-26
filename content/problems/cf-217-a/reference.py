from collections import defaultdict, deque


def solve():
    n = int(input())
    points = [tuple(map(int, input().split())) for _ in range(n)]

    by_x = defaultdict(list)
    by_y = defaultdict(list)
    for i, (x, y) in enumerate(points):
        by_x[x].append(i)
        by_y[y].append(i)

    visited = [False] * n
    components = 0

    for start in range(n):
        if visited[start]:
            continue
        components += 1
        visited[start] = True
        queue = deque([start])
        while queue:
            u = queue.popleft()
            x, y = points[u]
            for v in by_x.pop(x, ()):
                if not visited[v]:
                    visited[v] = True
                    queue.append(v)
            for v in by_y.pop(y, ()):
                if not visited[v]:
                    visited[v] = True
                    queue.append(v)

    print(components - 1)


solve()
