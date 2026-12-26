n = input().strip()
m = input().strip()

if n == "0":
    print("OK" if m == "0" else "WRONG_ANSWER")
else:
    cnt = [0] * 10
    for ch in n:
        cnt[int(ch)] += 1

    parts = []
    for d in range(1, 10):
        if cnt[d] > 0:
            parts.append(str(d))
            cnt[d] -= 1
            break

    for d in range(10):
        if cnt[d] > 0:
            parts.append(str(d) * cnt[d])

    ans = "".join(parts)
    print("OK" if ans == m else "WRONG_ANSWER")
