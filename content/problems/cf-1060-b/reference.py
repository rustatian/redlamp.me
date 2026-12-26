import sys


def solve():
    n = int(sys.stdin.readline())

    digits_count = 0
    sum_n = 0
    trailing_nines = 0
    in_trailing_nines = True

    while n > 0:
        digit = n % 10
        sum_n += digit
        digits_count += 1
        if in_trailing_nines and digit == 9:
            trailing_nines += 1
        else:
            in_trailing_nines = False
        n //= 10

    carries = max(0, digits_count - 1 - trailing_nines)
    print(sum_n + 9 * carries)


solve()
