import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, vb, vs = data[0], data[1], data[2]
    xs = data[3 : 3 + n]
    xu, yu = data[3 + n], data[4 + n]

    best_stop = 2
    best_x = xs[1]
    best_d2 = (xu - best_x) ** 2 + yu ** 2

    for i in range(2, n):
        x = xs[i]
        d2 = (xu - x) ** 2 + yu ** 2
        if d2 >= best_d2:
            continue
        da = (x - best_x) * vs
        rhs = vb * vb * (best_d2 - d2) - da * da
        if rhs >= 0 and 4 * da * da * vb * vb * d2 <= rhs * rhs:
            best_stop = i + 1
            best_x = x
            best_d2 = d2

    print(best_stop)


if __name__ == "__main__":
    solve()
