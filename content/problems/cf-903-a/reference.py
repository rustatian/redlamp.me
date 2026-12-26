n = int(input())
for _ in range(n):
    x = int(input())
    answer = "NO"
    for b in range(3):
        rest = x - 7 * b
        if rest >= 0 and rest % 3 == 0:
            answer = "YES"
            break
    print(answer)
