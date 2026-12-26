def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 100)
    for _ in range(n):
        line = r.Word(r"^[.C]+$")
        Need(len(line) == n)
    r.End()


if __name__ == "__main__":
    n = int(input())
    rows = [0] * n  # rows[i]: шоколадки в строке i
    cols = [0] * n  # cols[j]: шоколадки в столбце j
    for i in range(n):
        line = input()
        for j in range(n):
            if line[j] == "C":
                rows[i] += 1
                cols[j] += 1
    pairs = 0
    for k in rows + cols:
        pairs += k * (k - 1) // 2  # C(k, 2) пар в одном ряду
    print(pairs)
