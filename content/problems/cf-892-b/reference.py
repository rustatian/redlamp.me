import sys


def solve() -> None:
    data = sys.stdin.buffer.read().split()
    if not data:
        return
    n = int(data[0])
    L = list(map(int, data[1 : n + 1]))

    diff = [0] * n
    for i, length in enumerate(L):
        if i > 0 and length > 0:
            left = max(0, i - length)
            diff[left] += 1
            diff[i] -= 1

    alive = 0
    active_kills = 0
    for i in range(n):
        active_kills += diff[i]
        if active_kills == 0:
            alive += 1

    print(alive)


if __name__ == "__main__":
    solve()
