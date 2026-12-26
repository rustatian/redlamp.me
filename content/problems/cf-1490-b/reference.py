def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    total = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(3, 30_000)
        Need(n % 3 == 0)
        total += n
        Need(total <= 150_000)
        for _ in range(n):
            r.Int(0, 100)
    r.End()


if __name__ == "__main__":
    import sys

    readline = sys.stdin.readline
    answers = []
    for _ in range(int(readline())):
        n = int(readline())
        parts = readline().split()
        counts = [0, 0, 0]
        for part in parts:
            counts[int(part) % 3] += 1

        target = n // 3
        x = max(0, target - counts[0], counts[2] - target)
        y = counts[0] + x - target
        z = target + x - counts[2]
        answers.append(str(x + y + z))

    print("\n".join(answers))
