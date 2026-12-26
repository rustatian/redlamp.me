n = int(input())
s = input().strip()

seen = {(0, 0): 1}
x = 0
y = 0
ans = 0

for c in s:
    if c == "U":
        y += 1
    elif c == "D":
        y -= 1
    elif c == "R":
        x += 1
    else:
        x -= 1
    pos = (x, y)
    prev = seen.get(pos, 0)
    ans += prev
    seen[pos] = prev + 1

print(ans)
