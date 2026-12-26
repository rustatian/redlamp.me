def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 20)
    m = r.Int(1, 20)
    for _ in range(1 + n * m):
        v = int(r.Word(r"^[0-9]{1,19}$"))
        Need(0 <= v <= 1_000_000_000_000_000_000)
    r.End()


if __name__ == "__main__":
    import sys


    def solve() -> None:
        data = list(map(int, sys.stdin.read().split()))
        n, m, k = data[0], data[1], data[2]
        grid = []
        pos = 3
        for _ in range(n):
            grid.append(data[pos : pos + m])
            pos += m

        half1 = (n + m - 2) // 2
        half2 = (n + m - 2) - half1
        cnt: list[dict[int, int]] = [{} for _ in range(n)]

        def left_dfs(r: int, c: int, step: int, cur: int) -> None:
            if step == half1:
                row_map = cnt[r]
                row_map[cur] = row_map.get(cur, 0) + 1
                return
            if r + 1 < n:
                left_dfs(r + 1, c, step + 1, cur ^ grid[r + 1][c])
            if c + 1 < m:
                left_dfs(r, c + 1, step + 1, cur ^ grid[r][c + 1])

        left_dfs(0, 0, 0, grid[0][0])

        ans = 0

        def right_dfs(r: int, c: int, step: int, cur: int) -> None:
            nonlocal ans
            if step == half2:
                need = cur ^ k ^ grid[r][c]
                ans += cnt[r].get(need, 0)
                return
            if r > 0:
                right_dfs(r - 1, c, step + 1, cur ^ grid[r - 1][c])
            if c > 0:
                right_dfs(r, c - 1, step + 1, cur ^ grid[r][c - 1])

        right_dfs(n - 1, m - 1, 0, grid[n - 1][m - 1])
        print(ans)


    solve()
