n = int(input())
ax, ay = map(int, input().split())
bx, by = map(int, input().split())
cx, cy = map(int, input().split())

same_x = (bx < ax) == (cx < ax)
same_y = (by < ay) == (cy < ay)

if same_x and same_y:
    print("YES")
else:
    print("NO")
