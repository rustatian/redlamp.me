import sys


def main():
    data = sys.stdin.read().split()
    if not data:
        return
    n = int(data[0])
    rows = data[1 : 1 + n]

    counts = {}
    best = 0
    for row in rows:
        counts[row] = counts.get(row, 0) + 1
        if counts[row] > best:
            best = counts[row]

    print(best)


if __name__ == "__main__":
    main()
