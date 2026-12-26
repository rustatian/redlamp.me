n = int(input())
cards = input().split()
cards = list(map(int, cards))
left = 0
right = n - 1
scores = [0, 0]

for turn in range(n):
    if cards[left] > cards[right]:
        card = cards[left]
        left += 1
    else:
        card = cards[right]
        right -= 1
    scores[turn % 2] += card

print(*scores)
