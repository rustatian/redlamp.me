import sys


def min_steps(b):
    # prev stores b[i - 1], starting from virtual b[0] = 0
    total = 0
    prev = 0
    for target in b:
        total += abs(target - prev)
        prev = target
    return total


def main():
    tokens = sys.stdin.read().split()
    if not tokens:
        return
    n = int(tokens[0])
    b = [int(x) for x in tokens[1 : n + 1]]
    print(min_steps(b))


if __name__ == "__main__":
    main()
