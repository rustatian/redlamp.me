n = int(input())
i = 1
while True:
    digits = str(i)
    if n <= len(digits):
        print(digits[n - 1])
        break
    n -= len(digits)
    i += 1
