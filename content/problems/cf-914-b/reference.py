import sys


def solve():
    data = sys.stdin.buffer.read().split()
    if not data:
        return
    n = int(data[0])
    a = sorted(int(token) for token in data[1 : n + 1])

    cnt = 1
    for i in range(1, n):
        if a[i] == a[i - 1]:
            cnt += 1
        else:
            if cnt % 2 == 1:
                print("Conan")
                return
            cnt = 1

    # Check the last group of equal values
    if cnt % 2 == 1:
        print("Conan")
    else:
        print("Agasa")


solve()
