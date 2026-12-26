digits = input()
core = digits.rstrip("0")
back = core[::-1]
print("YES" if core == back else "NO")
