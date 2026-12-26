import sys

def solve() -> None:
    # Читаем все числа сразу для быстрого ввода при m до 10^5
    data = sys.stdin.buffer.read().split()
    if not data:
        return
    n = int(data[0])
    m = int(data[1])

    # deg[u] хранит количество кабелей, подключенных к узлу u
    deg = [0] * (n + 1)
    idx = 2
    for _ in range(m):
        u = int(data[idx])
        v = int(data[idx + 1])
        idx += 2
        deg[u] += 1
        deg[v] += 1

    deg1 = 0
    deg2 = 0
    deg_center = 0
    for node in range(1, n + 1):
        d = deg[node]
        if d == 1:
            deg1 += 1
        elif d == 2:
            deg2 += 1
        elif d == n - 1:
            deg_center += 1

    if deg1 == 2 and deg2 == n - 2:
        print("bus topology")
    elif deg2 == n:
        print("ring topology")
    elif deg1 == n - 1 and deg_center == 1:
        print("star topology")
    else:
        print("unknown topology")

solve()
