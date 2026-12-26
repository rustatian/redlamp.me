n = int(input())
cards = list(map(int, input().split()))

fives = 0
zeros = 0
for card in cards:
    if card == 5:
        fives += 1
    else:
        zeros += 1

if zeros == 0:
    # Без нуля нельзя получить делимость на 10
    print(-1)
elif fives < 9:
    # Меньше 9 пятёрок: сумма цифр кратна 9 только при 0 пятёрках
    print(0)
else:
    # Берём наибольшее число пятёрок, кратное 9, и все нули в конец
    use_fives = (fives // 9) * 9
    print("5" * use_fives + "0" * zeros)
