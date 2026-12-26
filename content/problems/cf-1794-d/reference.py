import math
import sys


def solve() -> None:
    mod = 998244353
    data = list(map(int, sys.stdin.buffer.read().split()))
    n = data[0]
    arr = data[1:]

    max_a = max(arr)
    is_prime = bytearray(b"\x01") * (max_a + 1)
    is_prime[0] = 0
    if max_a >= 1:
        is_prime[1] = 0
    for p in range(2, math.isqrt(max_a) + 1):
        if is_prime[p]:
            start = p * p
            is_prime[start : max_a + 1 : p] = b"\x00" * ((max_a - start) // p + 1)

    cnt = {}
    for x in arr:
        cnt[x] = cnt.get(x, 0) + 1

    size = 2 * n
    fact = [1] * (size + 1)
    for i in range(1, size + 1):
        fact[i] = fact[i - 1] * i % mod
    inv_fact = [1] * (size + 1)
    inv_fact[size] = pow(fact[size], mod - 2, mod)
    for i in range(size - 1, -1, -1):
        inv_fact[i] = inv_fact[i + 1] * (i + 1) % mod

    # Common factor: n! / product of all freq!
    base = fact[n]
    primes_ge2 = []
    cnt1 = 0
    for x, c in cnt.items():
        base = base * inv_fact[c] % mod
        if is_prime[x]:
            if c == 1:
                cnt1 += 1
            else:
                primes_ge2.append(c)

    m = len(primes_ge2)
    if m + cnt1 < n:
        print(0)
        return

    # Only degrees in [lo_final, hi_final] can reach n with cnt1 single primes.
    lo_final = max(0, n - cnt1)
    hi_final = min(m, n)
    dp = [0] * (hi_final + 1)
    dp[0] = 1
    for j, c in enumerate(primes_ge2, 1):
        hi = min(j, hi_final)
        lo = max(1, lo_final - (m - j))
        for k in range(hi, lo - 1, -1):
            dp[k] = (dp[k] + dp[k - 1] * c) % mod

    comb_sum = 0
    for k in range(lo_final, hi_final + 1):
        need = n - k
        comb = fact[cnt1] * inv_fact[need] % mod * inv_fact[cnt1 - need] % mod
        comb_sum = (comb_sum + dp[k] * comb) % mod

    print(base * comb_sum % mod)


solve()
