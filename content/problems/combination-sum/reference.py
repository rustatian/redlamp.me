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
