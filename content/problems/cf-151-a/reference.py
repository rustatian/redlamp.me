n, k, l, c, d, p, nl, np = map(int, input().split())

drink = k * l
slices = c * d
drink_per_round = n * nl
salt_per_round = n * np
rounds = 0
while drink >= drink_per_round and slices >= n and p >= salt_per_round:
    drink -= drink_per_round
    slices -= n
    p -= salt_per_round
    rounds += 1
print(rounds)
