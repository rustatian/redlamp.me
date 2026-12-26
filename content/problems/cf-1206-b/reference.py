import sys

read = sys.stdin.readline
n = int(read())
tokens = read().split()
coins = 0
negative = 0
zeros = 0
for token in tokens:
    x = int(token)
    if x < 0:
        coins += -1 - x
        negative += 1
    elif x > 0:
        coins += x - 1
    else:
        coins += 1
        zeros += 1

if zeros == 0 and negative % 2 == 1:
    coins += 2
print(coins)
