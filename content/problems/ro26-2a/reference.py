import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    l_cnt = data[0]
    t_cnt = data[1]
    sum_v = sum(data[2:2 + l_cnt])
    w = data[2 + l_cnt:2 + l_cnt + t_cnt]
    sum_w = sum(w)
    w.sort(reverse=True)
    pref = 0
    best = 0
    for k in range(1, t_cnt):
        pref += w[k - 1]
        if pref * l_cnt > k * sum_v and pref * t_cnt > k * sum_w:
            best = k
        else:
            break
    print(best)


solve()
