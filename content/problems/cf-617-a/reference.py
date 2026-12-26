x = int(input())
full, rest = divmod(x, 5)
steps = full
if rest:
    steps += 1
print(steps)
