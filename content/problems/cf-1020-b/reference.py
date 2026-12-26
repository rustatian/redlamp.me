n = int(input())
p = [0] + list(map(int, input().split()))

state = [0] * (n + 1)
ans = [0] * (n + 1)

for start in range(1, n + 1):
    if state[start] != 0:
        continue
    path = []
    cur = start
    while state[cur] == 0:
        state[cur] = 1
        path.append(cur)
        cur = p[cur]
    if state[cur] == 1:
        in_cycle = True
        while path:
            v = path.pop()
            state[v] = 2
            ans[v] = v if in_cycle else cur
            if v == cur:
                in_cycle = False
    else:
        target = ans[cur]
        while path:
            v = path.pop()
            state[v] = 2
            ans[v] = target

print(" ".join(map(str, ans[1:])))
