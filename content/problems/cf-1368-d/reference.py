import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n = data[0]
    nums = data[1 : 1 + n]

    bits = 20
    cnt = [0] * bits
    for x in nums:
        for b in range(bits):
            if x & (1 << b):
                cnt[b] += 1

    ans = 0
    for _ in range(n):
        val = 0
        for b in range(bits):
            if cnt[b] > 0:
                val |= 1 << b
                cnt[b] -= 1
        if val == 0:
            break
        ans += val * val
    print(ans)


solve()
