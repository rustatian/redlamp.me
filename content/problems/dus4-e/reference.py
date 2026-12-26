import sys

lines = sys.stdin.read().splitlines()
n = int(lines[0])
total = {}

for i in range(1, n + 1):
    s = lines[i].strip()
    local = {}
    prev = ""
    run = 0
    for ch in s:
        if ch == prev:
            run += 1
        else:
            prev = ch
            run = 1
        if run > local.get(ch, 0):
            local[ch] = run
    for ch, best in local.items():
        total[ch] = total.get(ch, 0) + best

print(max(total.values()))
