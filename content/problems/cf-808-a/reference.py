year = input()
place = 10 ** (len(year) - 1)
next_year = (int(year[0]) + 1) * place
print(next_year - int(year))
