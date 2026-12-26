digits = input().strip()
last = int(digits[-1])
winner = "Mahmoud" if last % 2 == 0 else "Ehab"
print(winner)
