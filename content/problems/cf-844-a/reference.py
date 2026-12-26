s = input().strip()
k = int(input())

if len(s) < k:
    print("impossible")
else:
    used = [False] * 26
    distinct = 0
    for ch in s:
        idx = ord(ch) - ord("a")
        if not used[idx]:
            used[idx] = True
            distinct += 1
    print(max(0, k - distinct))
