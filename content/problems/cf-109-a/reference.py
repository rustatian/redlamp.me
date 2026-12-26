n = int(input())
fours = (2 * (n % 7)) % 7
rem = n - 4 * fours
if rem < 0:
    print(-1)
else:
    print("4" * fours + "7" * (rem // 7))
