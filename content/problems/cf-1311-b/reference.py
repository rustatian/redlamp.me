import sys


def solve() -> None:
    data = sys.stdin.buffer.read().split()
    if not data:
        return
    it = iter(data)
    t = int(next(it))
    out = []

    for _ in range(t):
        n = int(next(it))
        m = int(next(it))
        a = [int(next(it)) for _ in range(n)]
        can_swap = [False] * (n - 1)
        for _ in range(m):
            can_swap[int(next(it)) - 1] = True

        # Check that prev_max <= seg_min across every segment boundary
        ok = True
        prev_max = None
        l = 0
        while l < n:
            seg_min = a[l]
            seg_max = a[l]
            r = l
            while r < n - 1 and can_swap[r]:
                r += 1
                if a[r] < seg_min:
                    seg_min = a[r]
                if a[r] > seg_max:
                    seg_max = a[r]
            if prev_max is not None and prev_max > seg_min:
                ok = False
                break
            prev_max = seg_max
            l = r + 1

        out.append("YES" if ok else "NO")

    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
