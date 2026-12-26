import sys


def solve():
    data = sys.stdin.read().split()
    s = data[0]
    k = int(data[1])

    n = len(s)
    if n % k != 0:
        print("NO")
        return

    block_len = n // k
    for start in range(0, n, block_len):
        part = s[start : start + block_len]
        if part != part[::-1]:
            print("NO")
            return

    print("YES")


if __name__ == "__main__":
    solve()
