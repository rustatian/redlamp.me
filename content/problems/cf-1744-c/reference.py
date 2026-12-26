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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32, Tests

    random = Mulberry32(seed)

    def traffic_light(c: str, s: str) -> str:
        return f"{len(s)} {c}\n{s}\n"

    def random_light(n: int) -> str:
        s = ["ryg"[Between(random, 0, 2)] for _ in range(n)]
        s[Between(random, 0, n - 1)] = "g"
        return traffic_light(s[Between(random, 0, n - 1)], "".join(s))

    # Generate colors r and y with g at about 1 percent of positions.
    rare = "".join("g" if random() < 0.01 else "ry"[Between(random, 0, 1)] for _ in range(200_000))
    out = [
        "1\n1 g\ng\n",
        "1\n2 r\ngr\n",
        "1\n3 y\nygy\n",
        "1\n5 r\ngrrrr\n",
    ]
    for _ in range(4):
        out.append(Tests([random_light(Between(random, 1, 30)) for _ in range(100)]))
    # Walking from each r to the next g takes about 2 * 10^10 steps for one g and n = 200_000.
    out.extend([
        Tests([traffic_light("r", "g" + "r" * (200_000 - 1))]),
        Tests([traffic_light("y", rare)]),
        Tests([random_light(20) for _ in range(10_000)]),
        Tests([traffic_light("r", "r" * (200_000 - 1) + "g")]),
    ])
    return out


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
