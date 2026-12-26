import sys


def solve() -> None:
    data = list(map(int, sys.stdin.read().split()))
    n, k, S = data[0], data[1], data[2]
    a = data[3 : 3 + n]
    fact = [1]
    while fact[-1] <= S:
        fact.append(fact[-1] * len(fact))
    max_f = len(fact) - 1

    def gen_half(arr: list[int]) -> list[dict[int, int]]:
        states: list[dict[int, int]] = [{} for _ in range(k + 1)]
        states[0][0] = 1
        for x in arr:
            fx = fact[x] if x <= max_f else -1
            new_states = [d.copy() for d in states]
            for u in range(k + 1):
                cur = states[u]
                if not cur:
                    continue
                target_same = new_states[u]
                for s, cnt in cur.items():
                    ns = s + x
                    if ns <= S:
                        target_same[ns] = target_same.get(ns, 0) + cnt
                if fx != -1 and u + 1 <= k:
                    target_next = new_states[u + 1]
                    for s, cnt in cur.items():
                        ns = s + fx
                        if ns <= S:
                            target_next[ns] = target_next.get(ns, 0) + cnt
            states = new_states
        return states

    mid = n // 2
    left = gen_half(a[:mid])
    right = gen_half(a[mid:])

    ans = 0
    pref: dict[int, int] = {}
    for u_l in range(k, -1, -1):
        u_r = k - u_l
        for s, cnt in right[u_r].items():
            pref[s] = pref.get(s, 0) + cnt
        for s, cnt in left[u_l].items():
            rc = pref.get(S - s)
            if rc:
                ans += cnt * rc
    print(ans)


solve()
