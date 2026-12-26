import sys


def solve():
    data = sys.stdin.read().split()
    if not data:
        return
    n = int(data[0])
    s = data[1]

    keys = {}
    bought = 0

    for i in range(n - 1):
        found = s[2 * i]
        keys[found] = keys.get(found, 0) + 1

        need = s[2 * i + 1].lower()
        if keys.get(need, 0) > 0:
            keys[need] -= 1
        else:
            bought += 1

    print(bought)


if __name__ == "__main__":
    solve()
