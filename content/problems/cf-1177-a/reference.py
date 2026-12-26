k = int(input())

digits = 1
count = 9
start = 1

while k > digits * count:
    k -= digits * count
    digits += 1
    count *= 10
    start *= 10

num = start + (k - 1) // digits
pos = (k - 1) % digits
print(str(num)[pos])
