class Solution:
    def combinationSum(self, candidates: list[int], target: int) -> list[list[int]]:
        candidates.sort()  # Sorting: числа по возрастанию
        res = []
        path = []

        def dfs(start, remain):
            if remain == 0:
                res.append(path[:])  # копия: path ещё изменится
                return
            for i in range(start, len(candidates)):
                if candidates[i] > remain:
                    break  # дальше числа ещё больше
                path.append(candidates[i])
                dfs(i, remain - candidates[i])  # i: это число можно взять снова
                path.pop()

        dfs(0, target)
        return res


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    a = Ints(args[0], 1, 30, 2, 40)
    Need(len(set(a)) == len(a))
    goal = Int(args[1], 1, 40)
    # The statement guarantees fewer than 150 combinations.
    dp = [0] * (goal + 1)
    dp[0] = 1
    for x in a:
        for s in range(x, goal + 1):
            dp[s] += dp[s - x]
    Need(dp[goal] < 150)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32, Repeat, Sample

    random = Mulberry32(seed)

    # Count combinations that sum to target. The statement allows fewer than 150.
    def count(candidates: list[int], target: int) -> int:
        ways = [0] * (target + 1)
        ways[0] = 1
        for c in candidates:
            for s in range(c, target + 1):
                ways[s] += ways[s - c]
        return ways[target]

    # Pick the largest target up to top with fewer than 150 combinations.
    # Target 1 always fits because each candidate is at least 2.
    def fit(candidates: list[int], top: int) -> str:
        target = top
        while count(candidates, target) >= 150:
            target -= 1
        return Call(candidates, target)

    # Candidates 11 to 40 give 19 combinations for target 40.
    return [
        Call([2], 1),
        Call([40], 40),
        Call([2], 40),
        Call([3], 40),
        Call([39, 40], 1),
        Call([2, 3], 7),
        *Repeat(
            6,
            lambda: fit(
                Sample(random, Between(random, 2, 10), 2, 20),
                Between(random, 1, 40),
            ),
        ),
        Call(Sample(random, 30, 11, 40), 40),
        fit(Sample(random, 30, 2, 40), 40),
    ]
