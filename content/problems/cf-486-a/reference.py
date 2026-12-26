n = int(input())
pairs = n // 2
answer = pairs
if n % 2:
    answer -= n
print(answer)
