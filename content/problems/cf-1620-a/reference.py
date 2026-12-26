t = int(input())
answers = []

for _ in range(t):
    s = input()
    same, other = True, False
    for letter in s:
        if letter == "N":
            same, other = other, True
    answers.append("YES" if same else "NO")

print("\n".join(answers))
