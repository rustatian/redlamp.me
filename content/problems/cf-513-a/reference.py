fields = input().split()
n1, n2, k1, k2 = map(int, fields)
winner = "First" if n1 > n2 else "Second"
print(winner)
