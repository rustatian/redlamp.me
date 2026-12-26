import sys
from bisect import insort

n = int(sys.stdin.readline())
free = list(range(10))

for _ in range(n):
    event = sys.stdin.read(1)
    if event == "L":
        free.pop(0)
    elif event == "R":
        free.pop()
    else:
        insort(free, int(event))

rooms = ["1"] * 10
for room in free:
    rooms[room] = "0"
print("".join(rooms))
