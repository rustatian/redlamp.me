t = int(input())
for _ in range(t):
    x = int(input())
    if x > 45:
        print(-1)
        continue
    left = x
    answer = ""
    for digit in range(9, 0, -1):
        take = min(left, digit)
        answer = str(take) + answer
        left -= take
        if left == 0:
            break
    print(answer)
