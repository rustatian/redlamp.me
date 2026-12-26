import sys


def solve():
    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    out = []
    pos = 1

    for _ in range(t):
        n = int(data[pos])
        s = data[pos + 1].decode()
        pos += 2

        if '<' not in s or '>' not in s:
            # Весь круг можно пройти в одну сторону
            out.append(str(n))
        else:
            # Возвратиться можно только через соседнюю '-'
            ans = 0
            for i in range(n):
                if s[i - 1] == '-' or s[i] == '-':
                    ans += 1
            out.append(str(ans))

    sys.stdout.write('\n'.join(out) + '\n')


solve()
