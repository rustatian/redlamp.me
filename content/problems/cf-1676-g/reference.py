def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    vertices = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(2, 4_000)
        vertices += n
        Need(vertices <= 200_000)
        for i in range(2, n + 1):
            r.Int(1, i - 1)
        s = r.Word(r"[BW]+")
        Need(len(s) == n)
    r.End()


if __name__ == "__main__":
    import sys

    read = sys.stdin.readline


    def solve_case():
        n = int(read())
        children = [[] for _ in range(n + 1)]
        for v, p in enumerate(map(int, read().split()), start=2):
            children[p].append(v)
        colors = read().strip()

        prefix = 0
        answer = 0
        stack = [(1, None)]
        while stack:
            v, before = stack.pop()
            if before is None:
                stack.append((v, prefix))
                prefix += 1 if colors[v - 1] == "W" else -1
                for child in reversed(children[v]):
                    stack.append((child, None))
            elif prefix == before:
                answer += 1

        return answer


    answers = [str(solve_case()) for _ in range(int(read()))]
    print("\n".join(answers))
