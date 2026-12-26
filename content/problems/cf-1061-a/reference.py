n, s = map(int, input().split())
coins, remainder = divmod(s, n)
if remainder > 0:
    coins += 1
print(coins)
