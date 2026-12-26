s = input().strip()
n = len(s)
left = 0
right = n - 1
diff = 0

while left < right:
    if s[left] != s[right]:
        diff += 1
    left += 1
    right -= 1

if diff == 1 or (diff == 0 and n % 2 == 1):
    print("YES")
else:
    print("NO")
