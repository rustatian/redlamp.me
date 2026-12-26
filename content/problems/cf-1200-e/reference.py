import sys


def prefix_last(pattern: str) -> int:
    m = len(pattern)
    pi = [0] * m
    j = 0
    for i in range(1, m):
        while j > 0 and pattern[i] != pattern[j]:
            j = pi[j - 1]
        if pattern[i] == pattern[j]:
            j += 1
        pi[i] = j
    return pi[-1]


def solve() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    words = data[1 : n + 1]

    res = list(words[0])
    for i in range(1, n):
        word = words[i]
        take = min(len(res), len(word))
        tail = "".join(res[len(res) - take :])
        overlap = prefix_last(word + "#" + tail)
        res.extend(word[overlap:])

    sys.stdout.write("".join(res) + "\n")


solve()
