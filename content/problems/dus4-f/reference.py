s = input().strip()
ans = 0
sign = 1
i = 0
n = len(s)

while i < n:
    if s[i] == "+":
        sign = 1
        i += 1
    elif s[i] == "-":
        sign = -1
        i += 1
    j = i
    while j < n and s[j] not in "+-":
        j += 1
    length = j - i
    val = 0
    for pos in range(length):
        ch = s[i + pos]
        if ch == "?":
            if sign == 1:
                digit = 9
            elif pos == 0 and length > 1:
                digit = 1
            else:
                digit = 0
        else:
            digit = ord(ch) - 48
        val = val * 10 + digit
    ans += sign * val
    i = j

print(ans)
