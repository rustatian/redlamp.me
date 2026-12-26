def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    total = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(2, 200_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
    r.End()


if __name__ == "__main__":
    import sys

    M = 998244353
    read = sys.stdin.readline
    answers = []
    for _ in range(int(read())):
        n = int(read())
        tasks = list(map(int, read().split()))
        high = max(tasks)
        leader_step = None
        if tasks.count(high) == 1:
            leader_step = tasks.count(high - 1) + 1

        ways = 1
        for size in range(1, n + 1):
            places = size
            if size == leader_step:
                places -= 1
            ways = ways * places % M
        answers.append(str(ways))

    print("\n".join(answers))
