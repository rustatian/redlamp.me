def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    t = r.Int(1, 100_000)
    ns = [r.Int(2, 100_000) for _ in range(t)]
    for ni in ns:
        r.Int(1, ni - 1)
    r.End()


if __name__ == "__main__":
    import sys

    M = 10**9 + 7
    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    ks = [int(x) for x in data[t + 1:2 * t + 1]]  # числа n не нужны: при k < n ответ зависит только от k
    K = max(ks)
    p = [1] * (K + 1)  # p[k] = 2 в степени k по модулю M
    for k in range(1, K + 1):
        p[k] = p[k - 1] * 2 % M
    print("\n".join(str(p[k]) for k in ks))
