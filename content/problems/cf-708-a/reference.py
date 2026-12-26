import sys


def solve() -> None:
    s = sys.stdin.read().strip()
    chars = list(s)
    n = len(chars)

    # Пропускаем начальные 'a', чтобы не превратить их в 'z'
    i = 0
    while i < n and chars[i] == 'a':
        i += 1

    # Вся String состоит из 'a': сдвигаем только последний символ
    if i == n:
        chars[-1] = 'z'
        print(''.join(chars))
        return

    # Сдвигаем непрерывный участок букв, отличных от 'a'
    while i < n and chars[i] != 'a':
        chars[i] = chr(ord(chars[i]) - 1)
        i += 1

    print(''.join(chars))


if __name__ == '__main__':
    solve()
