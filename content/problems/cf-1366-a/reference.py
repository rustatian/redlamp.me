import sys


def can_make(k: int, a: int, b: int) -> bool:
    if k > a or k > b:
        return False
    return (a - k) + (b - k) >= k


def max_tools(a: int, b: int) -> int:
    left = 0
    right = min(a, b)
    ans = 0
    while left <= right:
        mid = (left + right) // 2
        if can_make(mid, a, b):
            ans = mid
            left = mid + 1
        else:
            right = mid - 1
    return ans


def solve() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    t = int(data[0])
    out = []
    idx = 1
    for _ in range(t):
        a = int(data[idx])
        b = int(data[idx + 1])
        idx += 2
        out.append(str(max_tools(a, b)))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
