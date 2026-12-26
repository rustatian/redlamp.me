n, m = map(int, input().split())
prices = list(map(int, input().split()))
prices.sort()
earned = 0
for i in range(m):
    if prices[i] >= 0:
        break
    earned -= prices[i]
print(earned)
