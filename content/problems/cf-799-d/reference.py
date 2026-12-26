import sys


def solve() -> None:
    data = list(map(int, sys.stdin.read().split()))
    a, b, h, w, n = data[0], data[1], data[2], data[3], data[4]
    ext = sorted(data[5 : 5 + n], reverse=True)[:34]
    if (h >= a and w >= b) or (h >= b and w >= a):
        print(0)
        return

    lim = max(a, b)
    dp: dict[int, int] = {min(h, lim): min(w, lim)}
    for step, mult in enumerate(ext, 1):
        nxt: dict[int, int] = {}
        for x, y in dp.items():
            nx = x * mult
            if nx > lim:
                nx = lim
            if y > nxt.get(nx, 0):
                nxt[nx] = y
            ny = y * mult
            if ny > lim:
                ny = lim
            if ny > nxt.get(x, 0):
                nxt[x] = ny
        dp = nxt
        for x, y in dp.items():
            if (x >= a and y >= b) or (x >= b and y >= a):
                print(step)
                return
    print(-1)


solve()
