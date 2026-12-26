import sys


def solve():
    tokens = sys.stdin.read().split()
    if not tokens:
        return
    n = int(tokens[0])
    c25 = 0
    c50 = 0

    for i in range(1, n + 1):
        bill = int(tokens[i])
        if bill == 25:
            c25 += 1
        elif bill == 50:
            if c25 == 0:
                print("NO")
                return
            c25 -= 1
            c50 += 1
        else:  # bill == 100
            if c50 >= 1 and c25 >= 1:
                c50 -= 1
                c25 -= 1
            elif c25 >= 3:
                c25 -= 3
            else:
                print("NO")
                return

    print("YES")


if __name__ == "__main__":
    solve()
