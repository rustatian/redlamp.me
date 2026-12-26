import sys

data = sys.stdin.buffer.read().split()
n = int(data[0])
children = [[] for _ in range(n + 1)]
for i in range(2, n + 1):
    parent = int(data[i - 1])
    children[parent].append(i)

c = [0] + [int(x) for x in data[n : 2 * n]]

ans = 0
stack = [(1, 0)]  # (vertex, parent_color)
while stack:
    v, parent_color = stack.pop()
    if c[v] != parent_color:
        ans += 1
    for u in children[v]:
        stack.append((u, c[v]))

print(ans)
