square = input()
x = "abcdefgh".index(square[0]) + 1
y = int(square[1])
moves = 0
for ny in range(y - 1, y + 2):
    for nx in range(x - 1, x + 2):
        if nx == x and ny == y:
            continue
        if 1 <= nx <= 8 and 1 <= ny <= 8:
            moves += 1
print(moves)
