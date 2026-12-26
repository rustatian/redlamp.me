t = int(input())
for _ in range(t):
    a, b = map(int, input().split())
    cnt = len(str(b + 1)) - 1
    print(a * cnt)
