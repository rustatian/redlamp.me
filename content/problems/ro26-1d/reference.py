import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    m = data[0]
    t = data[1]
    bits = [1 << (data[2 + i] - 1) for i in range(m)]
    u_arr = [0] * (m - 1)
    v_arr = [0] * (m - 1)
    pos = 2 + m
    for i in range(m - 1):
        u_arr[i] = data[pos] - 1
        v_arr[i] = data[pos + 1] - 1
        pos += 2

    ans = [0] * (m - 1)
    full = (1 << t) - 1
    for mask in range(1, full + 1):
        sign = 1 if (t - mask.bit_count()) % 2 == 0 else -1
        parent = list(range(m))
        size = [1] * m
        cur = 0
        for b in bits:
            if b & mask:
                cur += 1
        for i in range(m - 1):
            u = u_arr[i]
            v = v_arr[i]
            if (bits[u] & mask) and (bits[v] & mask):
                ru = u
                while parent[ru] != ru:
                    parent[ru] = parent[parent[ru]]
                    ru = parent[ru]
                rv = v
                while parent[rv] != rv:
                    parent[rv] = parent[parent[rv]]
                    rv = parent[rv]
                if ru != rv:
                    if size[ru] < size[rv]:
                        ru, rv = rv, ru
                    cur += 2 * size[ru] * size[rv]
                    parent[rv] = ru
                    size[ru] += size[rv]
            ans[i] += sign * cur
    sys.stdout.write("\n".join(map(str, ans)) + "\n")


solve()
