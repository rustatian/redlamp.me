n, s = map(int, input().split())
a = input().split()
b = input().split()

possible = False
if a[0] == "1":
    if a[s - 1] == "1":
        possible = True
    elif b[s - 1] == "1":
        for i in range(s, n):
            if a[i] == b[i] == "1":
                possible = True
                break

print("YES" if possible else "NO")
