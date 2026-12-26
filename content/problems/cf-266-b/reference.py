n, t = map(int, input().split())
queue = list(input())

for second in range(t):
    i = 0
    while i + 1 < n:
        if queue[i] == "B" and queue[i + 1] == "G":
            queue[i], queue[i + 1] = queue[i + 1], queue[i]
            i += 2
        else:
            i += 1

print("".join(queue))
