import array
import collections
import math
import sys


def small_primes(limit: int) -> list[int]:
    if limit < 2:
        return []
    sieve = bytearray(b"\x01") * (limit + 1)
    sieve[0] = sieve[1] = 0
    for i in range(2, math.isqrt(limit) + 1):
        if sieve[i]:
            sieve[i * i : limit + 1 : i] = b"\x00" * ((limit - i * i) // i + 1)
    return [i for i, ok in enumerate(sieve) if ok]


def spf_sieve(limit: int) -> array.array:
    spf = array.array("I", range(limit + 1))
    for i in range(2, math.isqrt(limit) + 1):
        if spf[i] == i:
            for j in range(i * i, limit + 1, i):
                if spf[j] == j:
                    spf[j] = i
    return spf


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n = data[0]
    freq = collections.Counter(data[1 : n + 1])
    max_a = max(freq)
    if max_a == 1 or len(freq) == 1:
        print(0)
        return

    hist: dict[int, dict[int, int]] = {}
    if max_a <= 200_000 or len(freq) * 350 > max_a:
        spf = spf_sieve(max_a)
        for val, mult in freq.items():
            x = val
            while x > 1:
                p = spf[x]
                e = 0
                while x % p == 0:
                    x //= p
                    e += 1
                bucket = hist.get(p)
                if bucket is None:
                    hist[p] = {e: mult}
                else:
                    bucket[e] = bucket.get(e, 0) + mult
    else:
        primes = small_primes(math.isqrt(max_a))
        for val, mult in freq.items():
            x = val
            for p in primes:
                if p * p > x:
                    break
                if x % p == 0:
                    e = 0
                    while x % p == 0:
                        x //= p
                        e += 1
                    bucket = hist.get(p)
                    if bucket is None:
                        hist[p] = {e: mult}
                    else:
                        bucket[e] = bucket.get(e, 0) + mult
            if x > 1:
                bucket = hist.get(x)
                if bucket is None:
                    hist[x] = {1: mult}
                else:
                    bucket[1] = bucket.get(1, 0) + mult

    half = (n + 1) // 2
    ans = 0
    for bucket in hist.values():
        zeros = n - sum(bucket.values())
        if zeros >= half:
            for e, c in bucket.items():
                ans += e * c
        else:
            seen = zeros
            target = 0
            for e in sorted(bucket):
                seen += bucket[e]
                if seen >= half:
                    target = e
                    break
            ans += target * zeros
            for e, c in bucket.items():
                ans += abs(e - target) * c
    print(ans)


solve()
