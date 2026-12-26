def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        c = r.Word(r"^[ryg]$")
        s = r.Word(r"^[ryg]+$")
        total += n
        Need(len(s) == n and total <= 200_000 and "g" in s and c in s)
    r.End()


if __name__ == "__main__":
    import sys


    def main():
        data = sys.stdin.read().split()
        t = int(data[0])
        out = []
        for k in range(t):
            n = int(data[1 + 3 * k])
            c = data[2 + 3 * k]
            s = data[3 + 3 * k]
            # d - строка, записанная дважды: путь вправо от места i < n в d идёт по кругу
            d = s + s
            nxt = -1
            best = 0
            for i in range(2 * n - 1, -1, -1):
                if d[i] == "g":
                    nxt = i
                elif i < n and d[i] == c:
                    best = max(best, nxt - i)
            out.append(best)
        print("\n".join(map(str, out)))


    main()
