import sys


def verdict(s, n):
    target = "2020"
    left = 0
    while left < 4 and s[left] == target[left]:
        left += 1
    need = 4 - left
    if s[n - need:n] == target[left:]:
        return "YES"
    return "NO"


read = sys.stdin.readline
t = int(read())
answers = []
for _ in range(t):
    n = int(read())
    answers.append(verdict(read(), n))
print("\n".join(answers))
