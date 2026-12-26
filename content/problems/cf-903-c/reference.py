def solve():
    n = int(input())
    a = list(map(int, input().split()))

    counts = {}
    best = 0
    for x in a:
        counts[x] = counts.get(x, 0) + 1
        if counts[x] > best:
            best = counts[x]

    print(best)


if __name__ == "__main__":
    solve()
