import sys

data = list(map(int, sys.stdin.read().split()))
n = data[0]
parent = [0] * (n + 1)
child_count = [0] * (n + 1)

for i in range(1, n):
    p = data[i]
    parent[i + 1] = p
    child_count[p] += 1

leaf_children = [0] * (n + 1)
for v in range(2, n + 1):
    if child_count[v] == 0:
        leaf_children[parent[v]] += 1

for v in range(1, n + 1):
    if child_count[v] > 0 and leaf_children[v] < 3:
        print("No")
        break
else:
    print("Yes")
