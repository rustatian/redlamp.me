allowed = set("codeforces")
t = int(input())
for _ in range(t):
    c = input()
    print("YES" if c in allowed else "NO")
