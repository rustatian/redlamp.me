n = int(input())
tokens = input().split()
total = 0
for token in tokens:
    x = int(token)
    total += abs(x)
print(total)
