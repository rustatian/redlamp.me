import sys


def solve():
    n = int(sys.stdin.readline())
    s = sys.stdin.readline().strip()

    k = (n - 11) // 2
    seen8 = 0
    for i, ch in enumerate(s):
        if ch == "8":
            seen8 += 1
            if seen8 == k + 1:
                print("YES" if i <= 2 * k else "NO")
                return

    print("NO")


solve()
