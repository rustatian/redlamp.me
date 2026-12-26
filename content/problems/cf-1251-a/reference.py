import sys


def solve_case(s: str) -> str:
    working = [False] * 26
    n = len(s)
    i = 0
    while i < n:
        if i + 1 < n and s[i] == s[i + 1]:
            i += 2
        else:
            working[ord(s[i]) - ord("a")] = True
            i += 1
    return "".join(chr(ord("a") + k) for k in range(26) if working[k])


def main() -> None:
    line = sys.stdin.readline().strip()
    if not line:
        return
    t = int(line)
    for _ in range(t):
        s = sys.stdin.readline().strip()
        print(solve_case(s))


if __name__ == "__main__":
    main()
