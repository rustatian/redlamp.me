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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Mulberry32, RandomText, Tests
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def star_shape(n: int) -> list[int]:
        return [min(v, 1) - 1 for v in range(n)]

    def chain_with_leaves(n: int) -> list[int]:
        m = (n + 1) // 2
        return [v - 1 if v < m else v - m for v in range(n)]

    def heap_shape(n: int) -> list[int]:
        return [(v + 1) // 2 - 1 for v in range(n)]

    def color_test(parent: list[int], colors: str) -> str:
        parents = Join([parent[v] + 1 for v in range(1, len(parent))])
        return f"{len(parent)}\n{parents}\n{colors}\n"

    def colors_of(n: int) -> str:
        return RandomText(random, n, "BW")

    def alternating(n: int) -> str:
        return "BW" * (n // 2)

    def random4000(shape_fn, color_fn) -> str:
        return Tests([color_test(shape_fn(4000), color_fn(4000)) for _ in range(50)])

    shapes = (path_shape, star_shape, chain_with_leaves, heap_shape, random_shape)
    small_cases = []
    for _ in range(10000):
        n = Between(random, 2, 20)
        small_cases.append(color_test(random_shape(n), colors_of(n)))

    medium_batches = []
    for _ in range(3):
        batch = []
        for _ in range(100):
            n = Between(random, 2, 2000)
            batch.append(color_test(random_shape(n), colors_of(n)))
        medium_batches.append(Tests(batch))

    mixed_shapes = []
    for _ in range(40):
        n = Between(random, 2, 4000)
        shape_fn = shapes[Between(random, 0, len(shapes) - 1)]
        mixed_shapes.append(color_test(shape_fn(n), colors_of(n)))

    return [
        Tests([color_test(path_shape(2), "BB")]),
        Tests([color_test(path_shape(2), "BW")]),
        Tests([color_test(path_shape(2), "WW")]),
        Tests(small_cases),
        *medium_batches,
        Tests(mixed_shapes),
        random4000(path_shape, alternating),
        random4000(path_shape, colors_of),
        random4000(random_shape, colors_of),
        random4000(star_shape, colors_of),
    ]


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
