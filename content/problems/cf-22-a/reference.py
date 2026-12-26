n = int(input())
words = input().split()
seen = [False] * 201
for i in range(n):
    x = int(words[i])
    seen[x + 100] = True

found_first = False
for x in range(-100, 101):
    if seen[x + 100]:
        if found_first:
            print(x)
            break
        found_first = True
else:
    print("NO")
