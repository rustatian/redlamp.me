s = input().strip()
stack = []

# Maintain a non-increasing Stack of candidate characters
for ch in s:
    while stack and stack[-1] < ch:
        stack.pop()
    stack.append(ch)

print("".join(stack))
