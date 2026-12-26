import sys


def solve() -> None:
    a = sys.stdin.readline().strip()
    b = sys.stdin.readline().strip()

    c47 = 0
    c74 = 0
    for i in range(len(a)):
        if a[i] == "4" and b[i] == "7":
            c47 += 1
        elif a[i] == "7" and b[i] == "4":
            c74 += 1

    print(max(c47, c74))


if __name__ == "__main__":
    solve()
