digits = input()
i = 0
while i < len(digits) and digits[i] == "1":
    i += 1
    if digits.startswith("44", i):
        i += 2
    elif digits.startswith("4", i):
        i += 1

answer = "YES" if i == len(digits) else "NO"
print(answer)
