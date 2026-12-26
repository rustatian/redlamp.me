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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32, RandomText, Tests
    random = Mulberry32(seed)

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def chain_with_leaves(n: int) -> list[int]:
        m = (n + 1) // 2
        return [v - 1 if v < m else v - m for v in range(n)]

    def heap_shape(n: int) -> list[int]:
        return [(v + 1) // 2 - 1 for v in range(n)]

    def random_binary(n: int) -> list[int]:
        parent = [0] * n
        parent[0] = -1
        children = [0] * n
        free = [0]
        for v in range(1, n):
            i = Between(random, 0, len(free) - 1)
            p = free[i]
            parent[v] = p
            children[p] += 1
            if children[p] == 2:
                free[i] = free[-1]
                free.pop()
            free.append(v)
        return parent

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def binary_test(parent: list[int], side, letters_text: str) -> str:
        n = len(parent)
        label = labels(n, 1, True)
        child = [[0, 0] for _ in range(n + 1)]
        for v, p in enumerate(parent):
            if p != -1:
                s = side(v)
                if child[label[p]][s] != 0:
                    s = 1 - s
                child[label[p]][s] = label[v]
        parts = [f"{n}\n{letters_text}\n"]
        parts.extend(f"{c[0]} {c[1]}\n" for c in child[1:])
        return "".join(parts)

    def letters(n: int) -> str:
        return RandomText(random, n, "ULR")

    def any_side(_v: int) -> int:
        return Between(random, 0, 1)

    def left(_v: int) -> int:
        return 0

    def small(n: int) -> str:
        return binary_test(random_binary(n), any_side, letters(n))

    return [
        # Test n = 2 with left and right child and each root letter.
        Tests([
            binary_test(path_shape(2), lambda _v, s=i % 2: s, "ULR"[i // 2] + letters(1))
            for i in range(6)
        ]),
        Tests([small(2) for _ in range(50000)]),
        Tests([small(Between(random, 2, 10)) for _ in range(1000)]),
        *(Tests([small(Between(random, 2, 3000)) for _ in range(100)]) for _ in range(3)),
        Tests([binary_test(path_shape(100000), left, "U" * 100000)]),
        Tests([binary_test(path_shape(100000), lambda v: v % 2, letters(100000))]),
        Tests([binary_test(chain_with_leaves(100000), left, letters(100000))]),
        Tests([small(100000)]),
        Tests([binary_test(heap_shape(100000), any_side, letters(100000))]),
        Tests([small(50000) for _ in range(2)]),
    ]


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
