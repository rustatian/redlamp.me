def left_smaller(a: list[int]) -> list[int]:
    n = len(a)
    left = [-1] * n
    st: list[int] = []
    for i in range(n):
        while st and a[st[-1]] >= a[i]:
            st.pop()
        left[i] = st[-1] if st else -1
        st.append(i)
    return left


def right_smaller(a: list[int]) -> list[int]:
    n = len(a)
    right = [n] * n
    st: list[int] = []
    for i in range(n - 1, -1, -1):
        while st and a[st[-1]] >= a[i]:
            st.pop()
        right[i] = st[-1] if st else n
        st.append(i)
    return right


class Solution:
    def nearestSmallerSpans(self, a: list[int]) -> list[int]:
        left = left_smaller(a)
        right = right_smaller(a)
        return [right[i] - left[i] - 1 for i in range(len(a))]


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, 1, 10**9)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    cases = [
        [[1]],
        [[5, 5, 5, 5]],
        [[1, 2, 3, 4, 5, 6]],
        [[6, 5, 4, 3, 2, 1]],
        [[10**9, 1, 10**9, 1, 10**9]],
        [[Between(random, 1, 10) for _ in range(50)]],
        [[Between(random, 1, 10**9) for _ in range(500)]],
        [[1 + (i % 7) for i in range(2000)]],
        [[i + 1 for i in range(100_000)]],
        [[100_000 - i for i in range(100_000)]],
        [[Between(random, 1, 10**9) for _ in range(50_000)]],
        [[10**9] * 50_000],
    ]
    return Calls(cases)
