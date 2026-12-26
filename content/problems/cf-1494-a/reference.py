def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 1000)):
        s = r.Word(r"^[ABC]{2,50}$")
        Need(len(s) % 2 == 0)
    r.End()


if __name__ == "__main__":
    def valid(s, mask):
        depth = 0
        for c in s:
            i = ord(c) - ord("A")
            if mask & (1 << i):
                depth += 1
            else:
                depth -= 1
            if depth < 0:
                return False
        return depth == 0

    for _ in range(int(input())):
        s = input()
        found = False
        for mask in range(8):
            if valid(s, mask):
                found = True
                break
        print("YES" if found else "NO")
