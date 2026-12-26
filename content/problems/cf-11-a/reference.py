n, d = map(int, input().split())
tokens = input().split()
previous = int(tokens[0])
total = 0
for i in range(1, n):
    value = int(tokens[i])
    moves = 0
    if value <= previous:
        moves = (previous - value) // d + 1
    previous = value + moves * d
    total += moves
print(total)
