def gcd(x: int, y: int) -> int:
    # Euclidean algorithm for GCD
    while y:
        x, y = y, x % y
    return x


def solve() -> None:
    a = int(input())
    total = 0

    for b in range(2, a):
        x = a
        while x > 0:
            total += x % b
            x //= b

    count = a - 2
    g = gcd(total, count)
    print(f"{total // g}/{count // g}")


if __name__ == "__main__":
    solve()
