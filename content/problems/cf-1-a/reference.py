n, m, a = map(int, input().split())
rows = (n + a - 1) // a  # плит вдоль стороны n
cols = (m + a - 1) // a  # плит вдоль стороны m
print(rows * cols)
