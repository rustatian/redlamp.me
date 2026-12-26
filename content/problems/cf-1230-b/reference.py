import sys


def solve() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    k = int(data[1])
    digits = list(data[2])

    # Если замены запрещены, оставляем исходное число
    if k == 0:
        print("".join(digits))
        return

    # Однозначное число "0" не имеет ведущих нулей
    if n == 1:
        print("0")
        return

    # При n >= 2 минимальная допустимая первая цифра: "1"
    if digits[0] != "1":
        digits[0] = "1"
        k -= 1

    # Greedy: уменьшаем оставшиеся цифры слева направо, пока k > 0
    i = 1
    while i < n and k > 0:
        if digits[i] != "0":
            digits[i] = "0"
            k -= 1
        i += 1

    print("".join(digits))


if __name__ == "__main__":
    solve()
