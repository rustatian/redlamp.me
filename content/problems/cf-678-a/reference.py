n, k = map(int, input().split())
q = n // k  # сколько раз k целиком помещается в n
print((q + 1) * k)
