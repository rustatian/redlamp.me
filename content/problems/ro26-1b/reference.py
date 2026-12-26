import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    m = data[0]
    k = data[1]
    groups = {}
    for i in range(k):
        pos = data[2 + 3 * i]
        col = data[3 + 3 * i]
        val = data[4 + 3 * i]
        if val == 0:
            continue
        if col in groups:
            groups[col].append((pos, val))
        else:
            groups[col] = [(pos, val)]

    events = []
    for items in groups.values():
        if len(items) < 2:
            continue
        items.sort()
        left = 0
        s = 0
        for pos_r, val_r in items:
            s += val_r
            if s > 9:
                while s > 9:
                    s -= items[left][1]
                    left += 1
                events.append((pos_r, items[left - 1][0]))

    events.sort()
    ans = 0
    cur_l = 0
    prev_r = 1
    i = 0
    ne = len(events)
    while i < ne:
        r = events[i][0]
        if r > prev_r:
            a = prev_r
            b = r - 1
            ans += (b - a + 1) * (a + b - 2 * cur_l) // 2
            prev_r = r
        while i < ne and events[i][0] == r:
            if events[i][1] > cur_l:
                cur_l = events[i][1]
            i += 1
    if prev_r <= m:
        a = prev_r
        b = m
        ans += (b - a + 1) * (a + b - 2 * cur_l) // 2
    print(ans)


solve()
