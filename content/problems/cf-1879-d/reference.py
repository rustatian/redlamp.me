import sys

MOD = 998244353


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n = data[0]
    a = data[1 : n + 1]

    max_val = max(a)
    if max_val == 0:
        print(0)
        return

    max_b = max_val.bit_length()
    ans = 0

    for b in range(max_b):
        bit = 1 << b
        c0, c1 = 1, 0
        s0, s1 = 0, 0
        pref = 0
        cur = 0
        for j, x in enumerate(a, 1):
            if x & bit:
                pref ^= 1
            if pref:
                cur += j * c0 - s0
                c1 += 1
                s1 += j
            else:
                cur += j * c1 - s1
                c0 += 1
                s0 += j
        ans = (ans + (cur % MOD) * (bit % MOD)) % MOD

    print(ans)


solve()
