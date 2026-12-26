import sys
from collections import deque

lines = sys.stdin.read().splitlines()
q = int(lines[0])
left = deque()
right = deque()
left_sum = 0
right_sum = 0
out = []


def rebalance():
    global left_sum, right_sum
    if len(left) > len(right) + 1:
        v = left.pop()
        left_sum -= v
        right.appendleft(v)
        right_sum += v
    elif len(left) < len(right):
        v = right.popleft()
        right_sum -= v
        left.append(v)
        left_sum += v


for i in range(1, q + 1):
    parts = lines[i].split()
    op = parts[0]
    if op == "+":
        tp = int(parts[1])
        x = int(parts[2])
        if tp == 0:
            left.appendleft(x)
            left_sum += x
        elif tp == 1:
            right.appendleft(x)
            right_sum += x
        else:
            right.append(x)
            right_sum += x
        rebalance()
    elif op == "-":
        tp = int(parts[1])
        if tp == 0:
            left_sum -= left.popleft()
        elif tp == 1:
            left_sum -= left.pop()
        else:
            if right:
                right_sum -= right.pop()
            else:
                left_sum -= left.pop()
        rebalance()
    else:
        out.append("FIRST" if left_sum >= right_sum else "SECOND")

if out:
    print("\n".join(out))
