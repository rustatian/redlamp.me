import sys

read = sys.stdin.readline
n = int(read())
reports = [[] for _ in range(n + 1)]
level = []
for employee in range(1, n + 1):
    boss = int(read())
    if boss == -1:
        level.append(employee)
    else:
        reports[boss].append(employee)

groups = 0
while level:
    groups += 1
    next_level = []
    for boss in level:
        next_level.extend(reports[boss])
    level = next_level

print(groups)
