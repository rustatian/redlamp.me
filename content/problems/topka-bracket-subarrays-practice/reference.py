def count_valid(s: str) -> int:
    st: list[list[int]] = [[0, 1]]
    bal = 0
    ans = 0
    for ch in s:
        bal += 1 if ch == "(" else -1
        while st and st[-1][0] > bal:
            st.pop()
        if st and st[-1][0] == bal:
            ans += st[-1][1]
            st[-1][1] += 1
        else:
            st.append([bal, 1])
    return ans


class Solution:
    def countValidBracketSubarrays(self, s: str) -> int:
        return count_valid(s)


def validate(raw_input: str) -> None:
    from constraints import Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    s = args[0]
    Need(isinstance(s, str) and 1 <= len(s) <= 200_000 and set(s) <= {"(", ")"})


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    cases = [
        ["("],
        [")"],
        [")("],
        ["()()()()"],
        ["((((()))))"],
        [")))((("],
        ["".join("(" if Between(random, 0, 1) == 0 else ")" for _ in range(50))],
        ["".join("(" if Between(random, 0, 1) == 0 else ")" for _ in range(2000))],
        ["()" * 100_000],
        ["(" * 100_000 + ")" * 100_000],
        [")" * 50_000 + "(" * 50_000],
        ["".join("(" if Between(random, 0, 1) == 0 else ")" for _ in range(50_000))],
    ]
    return Calls(cases)
