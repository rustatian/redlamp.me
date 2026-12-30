import sys

MOD = 10**9 + 7


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    a = [int(x) for x in data[1 : 1 + n]]

    left = [-1] * n
    st: list[int] = []
    for i in range(n):
        while st and a[st[-1]] > a[i]:
            st.pop()
        left[i] = st[-1] if st else -1
        st.append(i)

    right = [n] * n
    st.clear()
    for i in range(n - 1, -1, -1):
        while st and a[st[-1]] >= a[i]:
            st.pop()
        right[i] = st[-1] if st else n
        st.append(i)

    ans = 0
    for i in range(n):
        ans = (ans + a[i] * (i - left[i]) * (right[i] - i)) % MOD
    sys.stdout.write(f"{ans}\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 200_000)
    for _ in range(n):
        r.Int(1, 10**9)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(arr: list[int]) -> str:
        return Lines([str(len(arr)), " ".join(str(x) for x in arr)])

    return [
        pack([1]),
        pack([2, 2]),
        pack([2, 2, 2, 2, 2]),
        pack([1, 2, 3, 4, 5]),
        pack([5, 4, 3, 2, 1]),
        pack([10**9, 10**9, 10**9]),
        pack([Between(random, 1, 5) for _ in range(40)]),
        pack([Between(random, 1, 10**9) for _ in range(1000)]),
        pack([1 + (i % 3) for i in range(50_000)]),
        pack([10**9] * 20_000),
        pack([Between(random, 1, 9) for _ in range(200_000)]),
        pack([Between(random, 1, 10**9) for _ in range(20_000)]),
        pack([30_000 - i for i in range(30_000)]),
    ]
