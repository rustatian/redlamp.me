def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    vertices = 0
    for _ in range(r.Int(1, 50_000)):
        n = r.Int(2, 300_000)
        vertices += n
        Need(vertices <= 300_000)
        s = r.Word(r"[ULR]+")
        Need(len(s) == n)
        left = [0] * (n + 1)
        right = [0] * (n + 1)
        is_child = [False] * (n + 1)
        for v in range(1, n + 1):
            lc = r.Int(0, n)
            if lc != 0:
                Need(lc != 1 and not is_child[lc])
                is_child[lc] = True
            rc = r.Int(0, n)
            if rc != 0:
                Need(rc != 1 and not is_child[rc])
                is_child[rc] = True
            left[v] = lc
            right[v] = rc
        stack = [1]
        visited = 0
        while stack:
            v = stack.pop()
            visited += 1
            if left[v] != 0:
                stack.append(left[v])
            if right[v] != 0:
                stack.append(right[v])
        Need(visited == n)
    r.End()


if __name__ == "__main__":
    import sys


    def minimum_changes(s, children):
        best = len(s)
        stack = [(1, 0)]
        while stack:
            v, cost = stack.pop()
            left, right = children[v]
            if not left and not right:
                best = min(best, cost)
            if right:
                stack.append((right, cost + (s[v - 1] != "R")))
            if left:
                stack.append((left, cost + (s[v - 1] != "L")))
        return best


    read = sys.stdin.readline
    answers = []
    for _ in range(int(read())):
        n = int(read())
        s = read().strip()
        children = [(0, 0)]
        for _ in range(n):
            children.append(tuple(map(int, read().split())))
        answers.append(str(minimum_changes(s, children)))
    print("\n".join(answers))
