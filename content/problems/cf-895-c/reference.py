import sys

MOD = 10**9 + 7
PRIMES = (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67)


def value_mask(x: int) -> int:
    mask = 0
    for i, p in enumerate(PRIMES):
        parity = 0
        while x % p == 0:
            x //= p
            parity ^= 1
        if parity:
            mask |= 1 << i
    return mask


def solve() -> None:
    data = sys.stdin.buffer.read().split()
    n = int(data[0])
    basis = [0] * len(PRIMES)
    rank = 0

    for raw in set(data[1 : n + 1]):
        mask = value_mask(int(raw))
        while mask:
            bit = mask.bit_length() - 1
            if basis[bit] == 0:
                basis[bit] = mask
                rank += 1
                break
            mask ^= basis[bit]

    print((pow(2, n - rank, MOD) - 1) % MOD)


solve()
