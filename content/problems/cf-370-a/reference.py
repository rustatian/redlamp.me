r1, c1, r2, c2 = map(int, input().split())

dr = abs(r1 - r2)
dc = abs(c1 - c2)

# Ладья: 1 ход по одной линии, иначе 2
if r1 == r2 or c1 == c2:
    rook = 1
else:
    rook = 2

# Слон: 0 на разных цветах, 1 на диагонали, иначе 2
if (r1 + c1) % 2 != (r2 + c2) % 2:
    bishop = 0
elif dr == dc:
    bishop = 1
else:
    bishop = 2

# Король: за 1 ход каждая координата меняется не более чем на 1
king = max(dr, dc)

print(rook, bishop, king)
