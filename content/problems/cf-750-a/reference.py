n, k = map(int, input().split())
left = 240 - k
solved = 0
for i in range(1, n + 1):
    need = 5 * i
    if need > left:
        break
    left -= need
    solved = i
print(solved)
