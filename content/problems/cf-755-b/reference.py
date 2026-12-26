import sys


def solve():
    input = sys.stdin.readline
    n, m = map(int, input().split())
    p_words = sorted(input().strip() for _ in range(n))
    e_words = sorted(input().strip() for _ in range(m))

    common = 0
    i = 0
    j = 0
    while i < n and j < m:
        if p_words[i] == e_words[j]:
            common += 1
            i += 1
            j += 1
        elif p_words[i] < e_words[j]:
            i += 1
        else:
            j += 1

    print("YES" if n + (common % 2) > m else "NO")


solve()
