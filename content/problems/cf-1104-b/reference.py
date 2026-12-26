import sys

s = sys.stdin.read().strip()
st = []
moves = 0

for ch in s:
    if st and st[-1] == ch:
        st.pop()
        moves += 1
    else:
        st.append(ch)

print("Yes" if moves % 2 == 1 else "No")
