import sys

data = list(map(int, sys.stdin.read().split()))
n = data[0]
a = data[1 : 1 + n]
q = data[1 + n]

size = 1
height = 0
while size < n:
    size <<= 1
    height += 1

INF = 10**18
mn = [INF] * (2 * size)
mx = [-INF] * (2 * size)
add = [0] * (2 * size)
for i, val in enumerate(a):
    mn[size + i] = val
    mx[size + i] = val
for i in range(size - 1, 0, -1):
    mn[i] = mn[2 * i] if mn[2 * i] < mn[2 * i + 1] else mn[2 * i + 1]
    mx[i] = mx[2 * i] if mx[2 * i] > mx[2 * i + 1] else mx[2 * i + 1]


def apply(node, delta):
    mn[node] += delta
    mx[node] += delta
    if node < size:
        add[node] += delta


def push(node):
    for shift in range(height, 0, -1):
        p = node >> shift
        d = add[p]
        if d:
            apply(2 * p, d)
            apply(2 * p + 1, d)
            add[p] = 0


def pull(node):
    while node > 1:
        node >>= 1
        d = add[node]
        l_mn, r_mn = mn[2 * node], mn[2 * node + 1]
        l_mx, r_mx = mx[2 * node], mx[2 * node + 1]
        mn[node] = (l_mn if l_mn < r_mn else r_mn) + d
        mx[node] = (l_mx if l_mx > r_mx else r_mx) + d


out = []
idx = 2 + n
for _ in range(q):
    tp = data[idx]
    idx += 1
    if tp == 1:
        l0 = data[idx] - 1 + size
        r0 = data[idx + 1] + size
        idx += 2
        push(l0)
        push(r0 - 1)
        cur_mn = INF
        cur_mx = -INF
        lc, rc = l0, r0
        while lc < rc:
            if lc & 1:
                if mn[lc] < cur_mn:
                    cur_mn = mn[lc]
                if mx[lc] > cur_mx:
                    cur_mx = mx[lc]
                lc += 1
            if rc & 1:
                rc -= 1
                if mn[rc] < cur_mn:
                    cur_mn = mn[rc]
                if mx[rc] > cur_mx:
                    cur_mx = mx[rc]
            lc >>= 1
            rc >>= 1
        out.append(str(cur_mx - cur_mn))
    else:
        l0 = data[idx] - 1 + size
        r0 = data[idx + 1] + size
        x = data[idx + 2]
        idx += 3
        lc, rc = l0, r0
        while lc < rc:
            if lc & 1:
                apply(lc, x)
                lc += 1
            if rc & 1:
                rc -= 1
                apply(rc, x)
            lc >>= 1
            rc >>= 1
        pull(l0)
        pull(r0 - 1)

if out:
    print("\n".join(out))
