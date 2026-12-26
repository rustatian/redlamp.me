# === SLUG: find-center-of-star-graph ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, StarEdges
    random = Mulberry32(seed)

    medium = []
    for _ in range(4):
        n = Between(random, 5, 1000)
        medium.append([StarEdges(random, n, Between(random, 1, n))])

    return Calls([
        [[[2, 1], [3, 2]]],
        [[[1, 3], [2, 3]]],
        [[[1, 2], [3, 1], [1, 4]]],
        [[[4, 1], [2, 4], [4, 3]]],
        *medium,
        [StarEdges(random, 10000, Between(random, 1, 10000))],
        [StarEdges(random, 50000, 1)],
        [StarEdges(random, 50000, 50000)],
        [StarEdges(random, 50000, Between(random, 1, 50000))],
    ])


# === SLUG: cf-1843-c ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32
    random = Mulberry32(seed)

    def big_number() -> int:
        return Between(random, 0, 99_999_999) * 100_000_000 + Between(random, 0, 99_999_999) + 1

    def mixed() -> int:
        return (big_number() - 1) // (10 ** Between(random, 0, 15)) + 1

    def numbers(values: list[int]) -> str:
        return f"{len(values)}\n" + "".join(f"{x}\n" for x in values)

    return [
        "1\n1\n",
        "1\n10000000000000000\n",
        numbers([1 << k for k in range(54)]),
        numbers([(1 << (k + 1)) - 1 for k in range(53)]),
        # Values above 2^53 catch float64 division rounding errors.
        numbers([(1 << 53) + 1, (1 << 53) + 3, 9_999_999_999_999_999]),
        numbers([Between(random, 1, 1000) for _ in range(100)]),
        numbers([Between(random, 1, 1_000_000_000) for _ in range(1000)]),
        numbers([big_number() for _ in range(10000)]),
        numbers([big_number() for _ in range(10000)]),
        numbers([mixed() for _ in range(10000)]),
        numbers([mixed() for _ in range(10000)]),
    ]


# === SLUG: time-needed-to-inform-all-employees ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, ChainWithLeaves, Labels, Mulberry32, PathShape, RandomShape
    random = Mulberry32(seed)

    def company(parent: list[int], least: int, most: int) -> list[object]:
        n = len(parent)
        label = Labels(random, n, 0, False)
        manager = [0] * n
        boss = [False] * n
        for v, p in enumerate(parent):
            manager[label[v]] = -1
            if p != -1:
                manager[label[v]] = label[p]
                boss[p] = True
        inform = [0] * n
        for v, is_boss in enumerate(boss):
            if is_boss:
                inform[label[v]] = Between(random, least, most)
        return [n, label[0], manager, inform]

    chain = [i + 1 for i in range(10)]
    chain[9] = -1
    return Calls([
        [1, 0, [-1], [0]],
        [8, 0, [-1, 0, 0, 0, 0, 0, 0, 0], [1000, 0, 0, 0, 0, 0, 0, 0]],
        [8, 7, [7, 7, 7, 7, 7, 7, 7, -1], [0, 0, 0, 0, 0, 0, 0, 5]],
        [10, 9, chain, [min(i, 1) * Between(random, 1, 1000) for i in range(10)]],
        company(RandomShape(random, 10), 1, 9),
        *(company(RandomShape(random, Between(random, 100, 5000)), 0, 1000) for _ in range(4)),
        [100000, 0, PathShape(100000), [min(99999 - i, 1) * 1000 for i in range(100000)]],
        company(ChainWithLeaves(100000), 0, 1000),
        company(RandomShape(random, 100000), 0, 1000),
        company(RandomShape(random, 100000), 1000, 1000),
    ])


# === SLUG: reorder-routes-to-make-all-paths-lead-to-the-city-zero ===
def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        Calls,
        ChainWithLeaves,
        Labels,
        Mulberry32,
        PathShape,
        RandomShape,
        ShuffleEdges,
        StarShape,
        TreeEdges,
    )
    random = Mulberry32(seed)

    def edges_of(parent: list[int], label: list[int]) -> list[list[int]]:
        return [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]

    def toward(edges: list[list[int]]) -> list[list[int]]:
        for e in edges:
            e[0], e[1] = e[1], e[0]
        return edges

    def away(parent: list[int]) -> list[list[int]]:
        return ShuffleEdges(random, edges_of(parent, Labels(random, len(parent), 0, True)), False)

    medium = []
    for _ in range(4):
        n = Between(random, 10, 5000)
        medium.append([n, TreeEdges(random, RandomShape(random, n), 0, False)])

    return Calls([
        [2, [[0, 1]]],
        [2, [[1, 0]]],
        [10, toward(away(StarShape(10)))],
        [10, away(StarShape(10))],
        [10, away(PathShape(10))],
        *medium,
        [50000, TreeEdges(random, PathShape(50000), 0, True)],
        [50000, TreeEdges(random, RandomShape(random, 50000), 0, False)],
        [50000, TreeEdges(random, ChainWithLeaves(50000), 0, True)],
        [50000, away(RandomShape(random, 50000))],
    ])


# === SLUG: cf-862-b ===
def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        ChainWithLeaves,
        Mulberry32,
        PathShape,
        RandomShape,
        StarShape,
        TreeEdges,
    )
    random = Mulberry32(seed)

    def make_input(parent: list[int]) -> str:
        edges = TreeEdges(random, parent, 1, False)
        return f"{len(parent)}\n" + "".join(f"{e[0]} {e[1]}\n" for e in edges)

    return [
        "1\n",
        "2\n2 1\n",
        make_input(StarShape(10)),
        make_input(PathShape(10)),
        *(make_input(RandomShape(random, Between(random, 10, 5000))) for _ in range(4)),
        make_input(PathShape(100000)),
        make_input(RandomShape(random, 100000)),
        make_input(ChainWithLeaves(100000)),
        make_input(RandomShape(random, 50000)),
    ]


# === SLUG: cf-1676-g ===
def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        ChainWithLeaves,
        HeapShape,
        Join,
        Mulberry32,
        PathShape,
        RandomShape,
        RandomText,
        StarShape,
        Tests,
    )
    random = Mulberry32(seed)

    def rand_shape(n: int) -> list[int]:
        return RandomShape(random, n)

    def color_test(parent: list[int], colors: str) -> str:
        parents = Join([parent[v] + 1 for v in range(1, len(parent))])
        return f"{len(parent)}\n{parents}\n{colors}\n"

    def colors_of(n: int) -> str:
        return RandomText(random, n, "BW")

    def alternating(n: int) -> str:
        return "BW" * (n // 2)

    def random4000(shape_fn, color_fn) -> str:
        return Tests([color_test(shape_fn(4000), color_fn(4000)) for _ in range(50)])

    shapes = (PathShape, StarShape, ChainWithLeaves, HeapShape, rand_shape)
    small_cases = []
    for _ in range(10000):
        n = Between(random, 2, 20)
        small_cases.append(color_test(rand_shape(n), colors_of(n)))

    medium_batches = []
    for _ in range(3):
        batch = []
        for _ in range(100):
            n = Between(random, 2, 2000)
            batch.append(color_test(rand_shape(n), colors_of(n)))
        medium_batches.append(Tests(batch))

    mixed_shapes = []
    for _ in range(40):
        n = Between(random, 2, 4000)
        shape_fn = shapes[Between(random, 0, len(shapes) - 1)]
        mixed_shapes.append(color_test(shape_fn(n), colors_of(n)))

    return [
        Tests([color_test(PathShape(2), "BB")]),
        Tests([color_test(PathShape(2), "BW")]),
        Tests([color_test(PathShape(2), "WW")]),
        Tests(small_cases),
        *medium_batches,
        Tests(mixed_shapes),
        random4000(PathShape, alternating),
        random4000(PathShape, colors_of),
        random4000(rand_shape, colors_of),
        random4000(StarShape, colors_of),
    ]


# === SLUG: count-nodes-with-the-highest-score ===
def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        Calls,
        HeapShape,
        Labels,
        Mulberry32,
        ParentsOf,
        PathShape,
        RandomBinaryShape,
    )
    random = Mulberry32(seed)

    def make_input(parent: list[int]) -> list[object]:
        return [ParentsOf(parent, Labels(random, len(parent), 0, True))]

    return Calls([
        [[-1, 0]],
        [[-1, 0, 0]],
        make_input(PathShape(5)),
        [HeapShape(7)],
        make_input(RandomBinaryShape(random, 10)),
        *(make_input(RandomBinaryShape(random, Between(random, 100, 5000))) for _ in range(4)),
        make_input(PathShape(100000)),
        make_input(HeapShape(100000)),
        make_input(RandomBinaryShape(random, 100000)),
    ])


# === SLUG: cf-1843-d ===
def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        ChainWithLeaves,
        Mulberry32,
        PathShape,
        RandomShape,
        StarShape,
        Tests,
        TreeEdges,
    )
    random = Mulberry32(seed)

    def rooted(parent: list[int]) -> list[list[int]]:
        return TreeEdges(random, parent, 1, True)

    def apple_test(n: int, edges: list[list[int]], q: int, pick) -> str:
        parts = [f"{n}\n"]
        parts.extend(f"{e[0]} {e[1]}\n" for e in edges)
        parts.append(f"{q}\n")
        parts.extend(f"{pick()} {pick()}\n" for _ in range(q))
        return "".join(parts)

    def vertex(n: int):
        return lambda: Between(random, 1, n)

    small_cases = []
    for _ in range(10000):
        n = Between(random, 2, 10)
        small_cases.append(apple_test(n, TreeEdges(random, RandomShape(random, n), 1, False), Between(random, 1, 10), vertex(n)))

    medium_batches = []
    for _ in range(3):
        batch = []
        for _ in range(Between(random, 2, 5)):
            n = Between(random, 10, 5000)
            batch.append(apple_test(n, TreeEdges(random, RandomShape(random, n), 1, False), Between(random, 1, 5000), vertex(n)))
        medium_batches.append(Tests(batch))

    return [
        "1\n2\n1 2\n4\n1 1\n1 2\n2 1\n2 2\n",
        "1\n3\n2 1\n3 2\n9\n1 1\n1 2\n1 3\n2 1\n2 2\n2 3\n3 1\n3 2\n3 3\n",
        Tests(small_cases),
        *medium_batches,
        Tests([apple_test(50000, rooted(PathShape(50000)), 50000, vertex(50000))]),
        # In the star tree, half of the query vertices hit center 1.
        Tests([apple_test(50000, rooted(StarShape(50000)), 50000, lambda: max(Between(random, -50000, 50000), 1))]),
        Tests([apple_test(50000, TreeEdges(random, RandomShape(random, 50000), 1, False), 50000, vertex(50000))]),
        Tests([apple_test(50000, rooted(ChainWithLeaves(50000)), 50000, vertex(50000))]),
    ]


# === SLUG: minimum-fuel-cost-to-report-to-the-capital ===
def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        Calls,
        ChainWithLeaves,
        Mulberry32,
        PathShape,
        RandomShape,
        StarShape,
        TreeEdges,
    )
    random = Mulberry32(seed)

    def capital(parent: list[int]) -> list[list[int]]:
        return TreeEdges(random, parent, 0, True)

    medium = []
    for _ in range(4):
        n = Between(random, 10, 5000)
        medium.append([TreeEdges(random, RandomShape(random, n), 0, False), Between(random, 1, n)])

    return Calls([
        [[], Between(random, 1, 100000)],
        [[[1, 0]], 1],
        [capital(StarShape(10)), 1],
        [capital(StarShape(10)), 100000],
        [capital(PathShape(10)), 1],
        *medium,
        [capital(PathShape(50000)), 1],
        [TreeEdges(random, RandomShape(random, 50000), 0, False), Between(random, 1, 100000)],
        [capital(ChainWithLeaves(50000)), 2],
    ])


# === SLUG: maximum-number-of-k-divisible-components ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, ChainWithLeaves, Mulberry32, PathShape, RandomShape, TreeEdges
    random = Mulberry32(seed)

    def divisible(values: list[int], k: int) -> list[int]:
        r = sum(values) % k
        if r == 0:
            return values
        for i, x in enumerate(values):
            if x >= r:
                values[i] -= r
                return values
        values[Between(random, 0, len(values) - 1)] += k - r
        return values

    def make_input(parent: list[int], most: int, k: int) -> list[object]:
        n = len(parent)
        values = [Between(random, 0, most) for _ in range(n)]
        return [n, TreeEdges(random, parent, 0, False), divisible(values, k), k]

    return Calls([
        [1, [], [Between(random, 0, 1_000_000_000)], 1],
        make_input(RandomShape(random, 8), 1_000_000_000, 1),
        make_input(RandomShape(random, 10), 0, Between(random, 1, 1_000_000_000)),
        make_input(RandomShape(random, 10), 20, Between(random, 2, 10)),
        *(
            make_input(RandomShape(random, Between(random, 100, 5000)), 1_000_000_000, Between(random, 2, 100))
            for _ in range(4)
        ),
        make_input(PathShape(30000), 5, 3),
        make_input(RandomShape(random, 30000), 1_000_000_000, 1_000_000_000),
        make_input(ChainWithLeaves(30000), 13, 7),
        make_input(RandomShape(random, 30000), 0, 1_000_000_000),
    ])


# === SLUG: cf-1900-c ===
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


# === SLUG: maximum-score-after-applying-operations-on-a-tree ===
def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        Calls,
        ChainWithLeaves,
        Mulberry32,
        PathShape,
        RandomShape,
        StarShape,
        TreeEdges,
    )
    random = Mulberry32(seed)

    def make_input(parent: list[int], most: int) -> list[object]:
        return [TreeEdges(random, parent, 0, True), [Between(random, 1, most) for _ in range(len(parent))]]

    def star_values(root: int, most: int) -> list[object]:
        values = [Between(random, 1, most) for _ in range(10)]
        values[0] = root
        return [TreeEdges(random, StarShape(10), 0, True), values]

    return Calls([
        make_input(PathShape(2), 1_000_000_000),
        star_values(1, 1_000_000_000),
        star_values(1_000_000_000, 10),
        make_input(PathShape(10), 1_000_000_000),
        make_input(RandomShape(random, 10), 10),
        *(make_input(RandomShape(random, Between(random, 100, 5000)), 1_000_000_000) for _ in range(4)),
        make_input(PathShape(20000), 1_000_000_000),
        make_input(RandomShape(random, 20000), 1_000_000_000),
        make_input(ChainWithLeaves(20000), 3),
    ])


# === SLUG: minimum-increments-to-equalize-leaf-paths ===
def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        Calls,
        ChainWithLeaves,
        Mulberry32,
        PathShape,
        RandomShape,
        StarShape,
        TreeEdges,
    )
    random = Mulberry32(seed)

    def make_input(parent: list[int], cost_fn) -> list[object]:
        n = len(parent)
        return [n, TreeEdges(random, parent, 0, True), [cost_fn() for _ in range(n)]]

    def up_to(most: int):
        return lambda: Between(random, 1, most)

    equal = Between(random, 1, 1_000_000_000)
    return Calls([
        make_input(PathShape(2), up_to(1_000_000_000)),
        make_input(StarShape(10), lambda: equal),
        make_input(StarShape(10), up_to(1_000_000_000)),
        make_input(PathShape(10), up_to(1_000_000_000)),
        make_input(RandomShape(random, 10), up_to(3)),
        *(
            make_input(RandomShape(random, Between(random, 100, 5000)), up_to(most))
            for most in (3, 3, 1_000_000_000, 1_000_000_000)
        ),
        make_input(PathShape(50000), up_to(1_000_000_000)),
        make_input(RandomShape(random, 50000), up_to(3)),
        make_input(ChainWithLeaves(50000), up_to(1_000_000_000)),
    ])


# === SLUG: cf-1528-a ===
def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        ChainWithLeaves,
        Mulberry32,
        PathShape,
        RandomShape,
        StarEdges,
        Tests,
        TreeEdges,
    )
    random = Mulberry32(seed)

    def segment_test(edges: list[list[int]], segment_fn) -> str:
        n = len(edges) + 1
        parts = [f"{n}\n"]
        for _ in range(n):
            lo, hi = segment_fn()
            parts.append(f"{lo} {hi}\n")
        parts.extend(f"{e[0]} {e[1]}\n" for e in edges)
        return "".join(parts)

    def segment(most: int):
        def draw() -> tuple[int, int]:
            lo = Between(random, 1, most)
            return lo, Between(random, lo, most)

        return draw

    def point() -> tuple[int, int]:
        x = Between(random, 1, 1_000_000_000)
        return x, x

    same = point()

    def random_tree(n: int) -> list[list[int]]:
        return TreeEdges(random, RandomShape(random, n), 1, False)

    return [
        Tests([segment_test(TreeEdges(random, PathShape(2), 1, False), lambda: same)]),
        Tests([segment_test(TreeEdges(random, PathShape(2), 1, False), lambda: (1, 1_000_000_000))]),
        Tests([segment_test(StarEdges(random, 4, Between(random, 1, 4)), segment(100))]),
        Tests([segment_test(TreeEdges(random, PathShape(3), 1, False), segment(100))]),
        Tests([segment_test(random_tree(Between(random, 2, 20)), segment(20)) for _ in range(250)]),
        *(
            Tests([segment_test(random_tree(Between(random, 10, 5000)), segment(1_000_000_000)) for _ in range(10)])
            for _ in range(3)
        ),
        Tests([
            segment_test(TreeEdges(random, PathShape(30000), 1, True), segment(1_000_000_000)),
            segment_test(random_tree(30000), segment(1_000_000_000)),
        ]),
        Tests([segment_test(StarEdges(random, 60000, 1), segment(1_000_000_000))]),
        Tests([segment_test(TreeEdges(random, ChainWithLeaves(60000), 1, True), segment(1_000_000_000))]),
        Tests([segment_test(random_tree(30000), point) for _ in range(2)]),
    ]


# === SLUG: longest-path-with-different-adjacent-characters ===
def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        Calls,
        ChainWithLeaves,
        Labels,
        Mulberry32,
        ParentsOf,
        PathShape,
        RandomShape,
        RandomText,
        StarShape,
    )
    random = Mulberry32(seed)

    def make_input(parent: list[int], letter_fn) -> list[object]:
        label = Labels(random, len(parent), 0, True)
        chars = [""] * len(parent)
        for v in range(len(parent)):
            chars[label[v]] = letter_fn(v)
        return [ParentsOf(parent, label), "".join(chars)]

    def any_of(alphabet: str):
        return lambda _v: RandomText(random, 1, alphabet)

    def alternate(v: int) -> str:
        return "ab"[v % 2]

    return Calls([
        [[-1], RandomText(random, 1, "abcdefghijklmnopqrstuvwxyz")],
        make_input(PathShape(10), lambda _v: "q"),
        make_input(PathShape(10), alternate),
        make_input(StarShape(10), lambda v: "zab"[min(v, 1) * Between(random, 1, 2)]),
        make_input(RandomShape(random, 10), any_of("ab")),
        *(
            make_input(RandomShape(random, Between(random, 100, 5000)), any_of(alphabet))
            for alphabet in ("ab", "ab", "abc", "abc")
        ),
        make_input(PathShape(100000), alternate),
        make_input(RandomShape(random, 100000), any_of("ab")),
        make_input(ChainWithLeaves(100000), any_of("abcdefghijklmnopqrstuvwxyz")),
    ])


# === SLUG: cf-1905-b ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32, PathShape, RandomShape, StarEdges, Tests, TreeEdges
    random = Mulberry32(seed)

    def edge_lines(n: int, edges: list[list[int]]) -> str:
        return f"{n}\n" + "".join(f"{e[0]} {e[1]}\n" for e in edges)

    def make_input(parent: list[int]) -> str:
        return edge_lines(len(parent), TreeEdges(random, parent, 1, False))

    return [
        Tests([make_input(PathShape(2))]),
        Tests([edge_lines(10, StarEdges(random, 10, Between(random, 1, 10)))]),
        Tests([make_input(PathShape(10))]),
        Tests([make_input(RandomShape(random, Between(random, 2, 10))) for _ in range(10000)]),
        *(
            Tests([make_input(RandomShape(random, Between(random, 10, 5000))) for _ in range(Between(random, 2, 5))])
            for _ in range(4)
        ),
        Tests([make_input(RandomShape(random, 10000)) for _ in range(10)]),
        Tests([edge_lines(100000, StarEdges(random, 100000, Between(random, 1, 100000)))]),
        Tests([make_input(PathShape(100000))]),
        Tests([make_input(RandomShape(random, 100000))]),
    ]


# === SLUG: cf-690-c2 ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, ChainWithLeaves, Mulberry32, PathShape, RandomShape, StarEdges, TreeEdges
    random = Mulberry32(seed)

    def make_input(n: int, edges: list[list[int]]) -> str:
        return f"{n} {n - 1}\n" + "".join(f"{e[0]} {e[1]}\n" for e in edges)

    def shaped(parent: list[int]) -> str:
        return make_input(len(parent), TreeEdges(random, parent, 1, False))

    return [
        shaped(PathShape(2)),
        make_input(10, StarEdges(random, 10, 1)),
        make_input(10, StarEdges(random, 10, Between(random, 2, 10))),
        shaped(PathShape(10)),
        "7 6\n2 1\n1 3\n4 2\n2 5\n6 3\n5 7\n",
        shaped(RandomShape(random, 10)),
        *(shaped(RandomShape(random, Between(random, 100, 5000))) for _ in range(3)),
        shaped(PathShape(100000)),
        shaped(RandomShape(random, 100000)),
        shaped(ChainWithLeaves(100000)),
    ]


# === SLUG: minimum-height-trees ===
def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        Calls,
        ChainWithLeaves,
        Mulberry32,
        PathShape,
        RandomShape,
        StarShape,
        TreeEdges,
    )
    random = Mulberry32(seed)

    def make_input(parent: list[int]) -> list[object]:
        return [len(parent), TreeEdges(random, parent, 0, False)]

    return Calls([
        [1, []],
        make_input(PathShape(2)),
        make_input(StarShape(10)),
        make_input(PathShape(9)),
        make_input(PathShape(10)),
        make_input(RandomShape(random, 10)),
        *(make_input(RandomShape(random, Between(random, 100, 5000))) for _ in range(4)),
        make_input(PathShape(20000)),
        make_input(RandomShape(random, 20000)),
        make_input(ChainWithLeaves(20000)),
    ])


# === SLUG: most-profitable-path-in-a-tree ===
def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        Calls,
        ChainWithLeaves,
        Labels,
        Mulberry32,
        PathShape,
        RandomShape,
        ShuffleEdges,
        StarShape,
    )
    random = Mulberry32(seed)

    def game(parent: list[int], at: int) -> list[object]:
        label = Labels(random, len(parent), 0, True)
        amount = [2 * Between(random, -5000, 5000) for _ in range(len(parent))]
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return [ShuffleEdges(random, edges, True), label[at], amount]

    def leaf(parent: list[int]) -> list[object]:
        return game(parent, len(parent) - 1)

    medium = []
    for _ in range(4):
        n = Between(random, 100, 5000)
        medium.append(game(RandomShape(random, n), Between(random, 1, n - 1)))

    return Calls([
        leaf(PathShape(2)),
        leaf(PathShape(5)),
        leaf(PathShape(6)),
        game(StarShape(10), Between(random, 1, 9)),
        game(RandomShape(random, 10), Between(random, 1, 9)),
        *medium,
        leaf(PathShape(50000)),
        leaf(RandomShape(random, 50000)),
        leaf(ChainWithLeaves(50000)),
    ])


# === SLUG: find-minimum-diameter-after-merging-two-trees ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, PathShape, RandomShape, StarShape, TreeEdges
    random = Mulberry32(seed)

    def edges_for(parent: list[int]) -> list[list[int]]:
        return TreeEdges(random, parent, 0, False)

    def random_edges(n: int) -> list[list[int]]:
        return edges_for(RandomShape(random, n))

    return Calls([
        [[], []],
        [[], edges_for(PathShape(10))],
        [edges_for(StarShape(Between(random, 2, 10))), edges_for(StarShape(Between(random, 2, 10)))],
        [edges_for(PathShape(5)), edges_for(PathShape(7))],
        [edges_for(PathShape(4)), edges_for(PathShape(6))],
        [random_edges(10), random_edges(10)],
        *(
            [random_edges(Between(random, 100, 5000)), random_edges(Between(random, 100, 5000))]
            for _ in range(3)
        ),
        [edges_for(PathShape(30000)), edges_for(PathShape(30000))],
        [random_edges(30000), random_edges(30000)],
        [edges_for(PathShape(30000)), edges_for(StarShape(30000))],
    ])


# === SLUG: minimize-the-total-price-of-the-trips ===
def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        Calls,
        ChainWithLeaves,
        Mulberry32,
        PathShape,
        RandomShape,
        StarShape,
        TreeEdges,
    )
    random = Mulberry32(seed)

    def make_case(parent: list[int], m: int) -> list[object]:
        n = len(parent)
        edges = TreeEdges(random, parent, 0, False)
        price = [2 * Between(random, 1, 500) for _ in range(n)]
        trips = [[Between(random, 0, n - 1), Between(random, 0, n - 1)] for _ in range(m)]
        return [n, edges, price, trips]

    return Calls([
        [1, [], [2], [[0, 0]]],
        [2, [[0, 1]], [2, 2], [[0, 0]]],
        [4, [[0, 1], [1, 2], [1, 3]], [2, 2, 10, 6], [[0, 3], [2, 1], [2, 3]]],
        make_case(PathShape(6), 10),
        make_case(StarShape(8), 15),
        make_case(RandomShape(random, 12), 20),
        make_case(RandomShape(random, 20), 40),
        make_case(PathShape(35), 60),
        make_case(StarShape(50), 100),
        make_case(RandomShape(random, 50), 100),
        make_case(ChainWithLeaves(50), 100),
    ])


# === SLUG: cf-161-d ===
def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        ChainWithLeaves,
        Mulberry32,
        PathShape,
        RandomShape,
        StarShape,
        TreeEdges,
    )
    random = Mulberry32(seed)

    def make_case(parent: list[int], k: int) -> str:
        edges = TreeEdges(random, parent, 1, False)
        return f"{len(parent)} {k}\n" + "".join(f"{e[0]} {e[1]}\n" for e in edges)

    return [
        "1 1\n",
        "2 1\n1 2\n",
        "2 2\n1 2\n",
        "5 2\n1 2\n2 3\n3 4\n2 5\n",
        "5 3\n1 2\n2 3\n3 4\n4 5\n",
        make_case(StarShape(10), 2),
        make_case(PathShape(20), 5),
        make_case(RandomShape(random, 50), 6),
        make_case(RandomShape(random, 250), 15),
        make_case(ChainWithLeaves(500), 25),
        make_case(RandomShape(random, 1500), 60),
        make_case(PathShape(2000), 150),
    ]


# === SLUG: cf-815-c ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, ChainWithLeaves, Mulberry32, PathShape, RandomShape, StarShape
    random = Mulberry32(seed)

    def make_case(parent: list[int], b: int, max_c: int) -> str:
        n = len(parent)
        parts = [f"{n} {b}\n"]
        for i in range(n):
            ci = Between(random, 2, max_c)
            di = Between(random, 1, ci - 1)
            if i == 0:
                parts.append(f"{ci} {di}\n")
            else:
                parts.append(f"{ci} {di} {parent[i] + 1}\n")
        return "".join(parts)

    return [
        "1 1\n2 1\n",
        "1 1\n5 2\n",
        "6 16\n10 9\n10 5 1\n12 2 1\n20 18 3\n10 2 3\n2 1 5\n",
        "5 10\n3 1\n3 1 1\n3 1 2\n3 1 3\n3 1 4\n",
        make_case(StarShape(6), 25, 20),
        make_case(PathShape(8), 30, 15),
        make_case(RandomShape(random, 15), 100, 30),
        make_case(RandomShape(random, 40), 500, 50),
        make_case(StarShape(80), 2000, 100),
        make_case(ChainWithLeaves(150), 5000, 200),
        make_case(RandomShape(random, 350), 1_000_000_000, 1_000_000_000),
    ]
