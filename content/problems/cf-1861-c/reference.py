import sys


def solve_case(s: str) -> str:
    length = 0
    sorted_len = 0
    unsorted_len = 0

    for ch in s:
        if ch == "+":
            length += 1
        elif ch == "-":
            if sorted_len == length:
                sorted_len -= 1
            if unsorted_len == length:
                unsorted_len = 0
            length -= 1
        elif ch == "1":
            if unsorted_len:
                return "NO"
            sorted_len = length
        else:
            if length < 2 or sorted_len == length:
                return "NO"
            if not unsorted_len:
                unsorted_len = length

    return "YES"


def solve() -> None:
    data = sys.stdin.read().split()
    t = int(data[0])
    out = [solve_case(data[i]) for i in range(1, t + 1)]
    sys.stdout.write("\n".join(out) + "\n")


solve()
