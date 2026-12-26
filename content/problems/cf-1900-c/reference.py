def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    vertices = 0
    for _ in range(r.Int(1, 50_000)):
        n = r.Int(2, 300_000)
        vertices += n
        Need(vertices <= 300_000)
        s = r.Word("ULR", 1)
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
    from gen import (
        Between,
        ChainWithLeaves,
        HeapShape,
        Labels,
        Mulberry32,
        PathShape,
        RandomBinaryShape,
        RandomText,
        Tests,
    )
    random = Mulberry32(seed)

    def binary_test(parent: list[int], side, letters_text: str) -> str:
        n = len(parent)
        label = Labels(random, n, 1, True)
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
        return binary_test(RandomBinaryShape(random, n), any_side, letters(n))

    return [
        # Test n = 2 with left and right child and each root letter.
        Tests([
            binary_test(PathShape(2), lambda _v, s=i % 2: s, "ULR"[i // 2] + letters(1))
            for i in range(6)
        ]),
        Tests([small(2) for _ in range(50000)]),
        Tests([small(Between(random, 2, 10)) for _ in range(1000)]),
        *(Tests([small(Between(random, 2, 3000)) for _ in range(100)]) for _ in range(3)),
        Tests([binary_test(PathShape(100000), left, "U" * 100000)]),
        Tests([binary_test(PathShape(100000), lambda v: v % 2, letters(100000))]),
        Tests([binary_test(ChainWithLeaves(100000), left, letters(100000))]),
        Tests([small(100000)]),
        Tests([binary_test(HeapShape(100000), any_side, letters(100000))]),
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
