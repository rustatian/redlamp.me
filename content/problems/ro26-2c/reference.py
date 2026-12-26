import sys


def solve() -> None:
    tokens = sys.stdin.buffer.read().split()
    q = int(tokens[0])
    idx = 1
    out = []
    for _ in range(q):
        h = int(tokens[idx])
        w = int(tokens[idx + 1])
        idx += 2
        grid = [[1 if ch == 40 else -1 for ch in tokens[idx + r]] for r in range(h)]
        idx += h
        ans = 0
        for c1 in range(w):
            row_sum = [0] * h
            row_min = [0] * h
            for c2 in range(c1, w):
                for r in range(h):
                    s = row_sum[r] + grid[r][c2]
                    row_sum[r] = s
                    if s < row_min[r]:
                        row_min[r] = s
                stack_val = []
                stack_cnt = []
                pref = 0
                for r in range(h):
                    if stack_val and stack_val[-1] == pref:
                        stack_cnt[-1] += 1
                    else:
                        stack_val.append(pref)
                        stack_cnt.append(1)
                    limit = pref + row_min[r]
                    while stack_val and stack_val[-1] > limit:
                        stack_val.pop()
                        stack_cnt.pop()
                    pref += row_sum[r]
                    if stack_val and stack_val[-1] == pref:
                        ans += stack_cnt[-1]
        out.append(str(ans))
    sys.stdout.write("\n".join(out) + "\n")


solve()
