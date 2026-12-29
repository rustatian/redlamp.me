import sys


def count_inversions(arr: list[int]) -> int:
    n = len(arr)
    a = arr[:]
    buf = [0] * n
    inv = 0
    width = 1
    while width < n:
        step = width * 2
        for left in range(0, n, step):
            mid = left + width
            if mid >= n:
                break
            right = left + step
            if right > n:
                right = n
            if a[mid - 1] <= a[mid]:
                continue
            i = left
            j = mid
            k = left
            while i < mid and j < right:
                if a[i] <= a[j]:
                    buf[k] = a[i]
                    i += 1
                else:
                    buf[k] = a[j]
                    j += 1
                    inv += mid - i
                k += 1
            while i < mid:
                buf[k] = a[i]
                i += 1
                k += 1
            while j < right:
                buf[k] = a[j]
                j += 1
                k += 1
            a[left:right] = buf[left:right]
        width = step
    return inv


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n = data[0]
    k = data[1]
    a = data[2:2 + n]

    pref = [0] * (n + 1)
    s = 0
    lo = a[0]
    hi = a[0]
    for i, x in enumerate(a, 1):
        s += x
        pref[i] = s
        if x < lo:
            lo = x
        if x > hi:
            hi = x

    while lo < hi:
        mid = (lo + hi + 1) // 2
        shifted = [pref[i] - mid * i for i in range(n + 1)]
        if count_inversions(shifted) < k:
            lo = mid
        else:
            hi = mid - 1

    print(lo)


solve()
