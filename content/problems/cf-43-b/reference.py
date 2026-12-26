s1 = input()
s2 = input()

a = sorted(ch for ch in s1 if ch != " ")
b = sorted(ch for ch in s2 if ch != " ")

i = 0
j = 0
while i < len(a) and j < len(b):
    if a[i] == b[j]:
        i += 1
        j += 1
    elif a[i] < b[j]:
        i += 1
    else:
        break

print("YES" if j == len(b) else "NO")
