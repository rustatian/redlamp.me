import sys


def solve() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    n = int(data[0])
    s = data[1]

    # Greedy: delete the first character greater than the next one, or the last one
    pos = n - 1
    for i in range(n - 1):
        if s[i] > s[i + 1]:
            pos = i
            break

    sys.stdout.write(s[:pos] + s[pos + 1:] + "\n")


if __name__ == "__main__":
    solve()
