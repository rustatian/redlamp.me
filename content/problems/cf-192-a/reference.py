def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    r.Int(1, 1_000_000_000)
    r.End()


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
