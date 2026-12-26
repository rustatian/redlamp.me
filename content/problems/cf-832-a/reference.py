n, k = map(int, input().split())
turns = n // k
print("YES" if turns % 2 else "NO")
