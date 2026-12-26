import sys


def solve(a: list[int]) -> str:
    # Linear Search: check whether any element is odd
    for x in a:
        if x % 2 == 1:
            return "First"
    return "Second"


def main() -> None:
    data = sys.stdin.buffer.read().split()
    if not data:
        return
    n = int(data[0])
    a = [int(data[i]) for i in range(1, n + 1)]
    print(solve(a))


if __name__ == "__main__":
    main()
