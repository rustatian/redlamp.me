n = int(input())
m = int(input())
drives = [int(input()) for _ in range(n)]
drives.sort(reverse=True)

total = 0
for used, size in enumerate(drives, start=1):
    total += size
    if total >= m:
        print(used)
        break
