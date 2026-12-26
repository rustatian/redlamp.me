n = int(input())
a = list(map(int, input().split()))

has_one = False
for i in range(n):
    if a[i] == 1:
        has_one = True
        break

if has_one:
    print(-1)
else:
    print(1)
