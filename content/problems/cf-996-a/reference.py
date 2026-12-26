remaining = int(input())
notes = 0
for value in (100, 20, 10, 5, 1):
    notes += remaining // value
    remaining %= value
print(notes)
