def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    sum_n = 0
    for _ in range(r.Int(1, 1000)):
        n = r.Int(1, 100_000)
        sum_n += n
        Need(sum_n <= 100_000)
        a = r.Word(r"^[0-9]+$")
        Need(len(a) == n)
    r.End()


if __name__ == "__main__":
    import sys

    input = sys.stdin.readline

    t = int(input())
    out = []
    for _ in range(t):
        n = int(input())
        digits = input().strip()
        cnt = {0: 1}  # cnt[s] - сколько раз уже встретился префикс s; до цикла это префикс 0 на позиции 0
        s = 0
        ans = 0
        for c in digits:
            s += int(c) - 1
            ans += cnt.get(s, 0)  # каждый более ранний префикс s даёт один хороший Subarray
            cnt[s] = cnt.get(s, 0) + 1
        out.append(str(ans))
    print("\n".join(out))
