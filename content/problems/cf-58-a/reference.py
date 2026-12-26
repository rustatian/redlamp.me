s = input().strip()
target = "hello"
j = 0

for i in range(len(s)):
    if s[i] == target[j]:
        j += 1
        if j == len(target):
            break

print("YES" if j == len(target) else "NO")
