import sys


def solve():
    data = sys.stdin.buffer.read().split()
    if not data:
        return
    k = int(data[0])
    a = int(data[1])
    b = int(data[2])

    qa = a // k
    qb = b // k

    if (qa == 0 and b % k != 0) or (qb == 0 and a % k != 0):
        print(-1)
    else:
        print(qa + qb)


if __name__ == "__main__":
    solve()
