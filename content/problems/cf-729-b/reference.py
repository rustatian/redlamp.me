import sys


def main():
    first = sys.stdin.buffer.readline().split()
    n, m = int(first[0]), int(first[1])
    has_up = [False] * m
    zeros_down = [0] * m
    ans = 0

    for _ in range(n):
        row = list(map(int, sys.stdin.buffer.readline().split()))
        has_left = False
        zeros_right = 0
        for c in range(m):
            if row[c] == 1:
                ans += zeros_right + zeros_down[c]
                zeros_right = 0
                zeros_down[c] = 0
                has_left = True
                has_up[c] = True
            else:
                if has_left:
                    ans += 1
                if has_up[c]:
                    ans += 1
                zeros_right += 1
                zeros_down[c] += 1

    print(ans)


main()
