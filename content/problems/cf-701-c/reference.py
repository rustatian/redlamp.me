import sys


def solve() -> None:
    tokens = sys.stdin.read().split()
    n = int(tokens[0])
    s = tokens[1]

    need = len(set(s))
    cnt: dict[str, int] = {}
    have = 0
    l = 0
    best = n
    for r, ch in enumerate(s):
        prev = cnt.get(ch, 0)
        if prev == 0:
            have += 1
        cnt[ch] = prev + 1
        while have == need:
            length = r - l + 1
            if length < best:
                best = length
            left_ch = s[l]
            cnt[left_ch] -= 1
            if cnt[left_ch] == 0:
                have -= 1
            l += 1
    print(best)


solve()
