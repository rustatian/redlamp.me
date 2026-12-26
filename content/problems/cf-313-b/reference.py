import sys


def main():
    readline = sys.stdin.readline
    s = readline().strip()
    n = len(s)

    pref = [0] * n
    for i in range(1, n):
        pref[i] = pref[i - 1] + (1 if s[i - 1] == s[i] else 0)

    m = int(readline())
    for _ in range(m):
        l, r = map(int, readline().split())
        sys.stdout.write(f"{pref[r - 1] - pref[l - 1]}\n")


if __name__ == "__main__":
    main()
