import sys

read = sys.stdin.readline
for _ in range(int(read())):
    n = int(read())
    words = read().split()
    x = int(words[0])
    for i in range(1, n):
        x &= int(words[i])
    print(x)
