import sys


def is_fair(x: int) -> bool:
    temp = x
    while temp > 0:
        digit = temp % 10
        if digit != 0 and x % digit != 0:
            return False
        temp //= 10
    return True


def solve() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    t = int(data[0])
    out = []
    for i in range(1, t + 1):
        x = int(data[i])
        while not is_fair(x):
            x += 1
        out.append(str(x))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
