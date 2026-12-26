import sys


def solve() -> None:
    s = sys.stdin.read().strip()
    n = len(s)
    pi = [0] * n
    j = 0
    for i in range(1, n):
        while j > 0 and s[i] != s[j]:
            j = pi[j - 1]
        if s[i] == s[j]:
            j += 1
        pi[i] = j

    length = pi[-1]
    if length == 0:
        print("Just a legend")
        return

    found_inside = False
    for i in range(n - 1):
        if pi[i] == length:
            found_inside = True
            break

    if found_inside:
        print(s[:length])
        return

    fallback = pi[length - 1]
    if fallback > 0:
        print(s[:fallback])
    else:
        print("Just a legend")


solve()
