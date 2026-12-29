import math
import sys
from bisect import bisect_right


def is_prime(x: int) -> bool:
    if x < 2:
        return False
    if x % 2 == 0:
        return x == 2
    d = 3
    while d * d <= x:
        if x % d == 0:
            return False
        d += 2
    return True


def next_prime(n: int) -> int:
    x = 2 if n < 2 else n
    while not is_prime(x):
        x += 1
    return x


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    m = data[0]
    arr = data[1 : 1 + m]
    arr.sort()
    max_c = arr[-1]
    if max_c == 1:
        print(0)
        return

    pref = [0] * (m + 1)
    s = 0
    for i, val in enumerate(arr):
        s += val
        pref[i + 1] = s
    total_sum = pref[m]
    ans = total_sum - m

    limit = next_prime(max_c)
    sieve = bytearray(b"\x01") * (limit + 1)
    sieve[0] = 0
    sieve[1] = 0
    root = math.isqrt(limit)
    for i in range(2, root + 1):
        if sieve[i]:
            sieve[i * i : limit + 1 : i] = bytes(len(range(i * i, limit + 1, i)))

    small_bound = math.isqrt(2 * max_c)
    small_end = small_bound if small_bound < limit else limit
    for p in range(2, small_end + 1):
        if not sieve[p]:
            continue
        powers = [1]
        cur = p
        while True:
            powers.append(cur)
            if cur >= max_c:
                break
            cur *= p
        cost = 0
        prev_idx = 0
        k = len(powers)
        for j in range(k):
            pw = powers[j]
            if j + 1 < k:
                mid = (pw + powers[j + 1]) >> 1
                next_idx = bisect_right(arr, mid, prev_idx, m)
            else:
                next_idx = m
            if next_idx > prev_idx:
                split = bisect_right(arr, pw, prev_idx, next_idx)
                left_cnt = split - prev_idx
                if left_cnt:
                    cost += left_cnt * pw - (pref[split] - pref[prev_idx])
                right_cnt = next_idx - split
                if right_cnt:
                    cost += (pref[next_idx] - pref[split]) - right_cnt * pw
                prev_idx = next_idx
                if prev_idx == m:
                    break
        if cost < ans:
            ans = cost

    start_large = small_bound + 1
    if start_large < 2:
        start_large = 2
    if start_large <= limit:
        idx_mid = bisect_right(arr, (start_large + 1) >> 1)
        idx_p = bisect_right(arr, start_large)
        for p in range(start_large, limit + 1):
            if not sieve[p]:
                continue
            mid = (p + 1) >> 1
            while idx_mid < m and arr[idx_mid] <= mid:
                idx_mid += 1
            while idx_p < m and arr[idx_p] <= p:
                idx_p += 1
            cost = (
                2 * pref[idx_mid]
                - idx_mid
                + total_sum
                - 2 * pref[idx_p]
                + (2 * idx_p - idx_mid - m) * p
            )
            if cost < ans:
                ans = cost

    print(ans)


solve()
