n = int(input())
row = [1] * n
for i in range(1, n):
    for j in range(1, n):
        row[j] += row[j - 1]
print(row[-1])
