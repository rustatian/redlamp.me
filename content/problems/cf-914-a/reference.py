n = int(input())
words = input().split()
best = -10**6
for word in words:
    x = int(word)
    root = 0
    while root * root < x:
        root += 1
    if root * root != x:
        best = max(best, x)
print(best)
