import sys

MOD = 10**9 + 7


def solve() -> None:
    data = sys.stdin.buffer.read().split()
    n = int(data[0])
    a = [int(x) for x in data[1 : n + 1]]

    all_and = a[0]
    max_val = 0
    for x in a:
        all_and &= x
        if x > max_val:
            max_val = x

    if all_and != 0:
        print(0)
        return
    if max_val == 0:
        print((pow(2, n, MOD) - 1) % MOD)
        return

    b = max_val.bit_length()
    size = 1 << b
    f = [0] * size
    for x in a:
        f[x] += 1

    # Superset SOS DP: after step i, f[mask] sums all x that contain mask on bits 0..i.
    for i in range(b):
        bit = 1 << i
        step = bit << 1
        for start in range(0, size, step):
            mid = start + bit
            for j in range(start, mid):
                f[j] += f[j + bit]

    pow2 = [1] * (n + 1)
    for i in range(1, n + 1):
        pow2[i] = (pow2[i - 1] * 2) % MOD

    ans = 0
    for mask in range(size):
        cnt = f[mask]
        if cnt:
            ways = pow2[cnt] - 1
            if mask.bit_count() & 1:
                ans = (ans - ways) % MOD
            else:
                ans = (ans + ways) % MOD

    print(ans)


solve()
