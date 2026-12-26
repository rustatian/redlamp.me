import sys


def solve() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    t = int(data[0])
    idx = 1
    out = []

    for _ in range(t):
        n = int(data[idx])
        idx += 1
        a = [int(x) for x in data[idx : idx + n]]
        idx += n

        # Map each Prefix Sum to its 1-based end position in Hash Table
        pos = {}
        pref = 0
        for i, x in enumerate(a, start=1):
            pref += x
            pos[pref] = i

        total = pref
        ans = n
        target = 0

        for k in range(1, n + 1):
            if k >= ans:
                break
            target += a[k - 1]
            if total % target != 0:
                continue

            max_len = k
            prev = k
            ok = True
            need = target * 2

            # Jump directly to expected segment end sums: 2*target, 3*target, ...
            while need <= total:
                if need not in pos:
                    ok = False
                    break
                nxt = pos[need]
                if nxt - prev > max_len:
                    max_len = nxt - prev
                prev = nxt
                need += target

            if ok and max_len < ans:
                ans = max_len

        out.append(str(ans))

    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    solve()
