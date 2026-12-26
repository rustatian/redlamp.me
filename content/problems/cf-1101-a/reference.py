def solve_query(l, r, d):
    if d < l or d > r:
        return d
    return (r // d + 1) * d


q = int(input())
for _ in range(q):
    l, r, d = map(int, input().split())
    print(solve_query(l, r, d))
