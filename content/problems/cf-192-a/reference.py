def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    r.Int(1, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32

    random = Mulberry32(seed)

    def triangular(k: int) -> int:
        return k * (k + 1) // 2

    out = ["1\n", "2\n", "3\n", "4\n", "5\n", "6\n", "256\n", "512\n"]
    for _ in range(2):
        out.append(f"{Between(random, 1, 1_000_000)}\n")
    out.append(f"{triangular(Between(random, 1, 1000)) + triangular(Between(random, 1, 1000))}\n")
    # A NO answer forces a solution to check every triangular number below n.
    out.extend(["1000000000\n", "999950883\n", "999999999\n"])
    return out


if __name__ == "__main__":
    n = int(input())
    tri = []  # tri[i] = T(i + 1), по возрастанию
    k = 1
    while k * (k + 1) // 2 < n:
        tri.append(k * (k + 1) // 2)
        k += 1
    answer = "NO"
    lo, hi = 0, len(tri) - 1  # пара может стоять только в tri[lo..hi]
    while lo <= hi:
        s = tri[lo] + tri[hi]
        if s == n:
            answer = "YES"
            break
        if s < n:
            lo += 1
        else:
            hi -= 1
    print(answer)
