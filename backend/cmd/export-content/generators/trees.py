# === SLUG: find-center-of-star-graph ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def star(n: int, center: int) -> list[list[int]]:
        edges = [[center, v] for v in range(1, n + 1) if v != center]
        return shuffle_edges(edges, True)

    medium = []
    for _ in range(4):
        n = Between(random, 5, 1000)
        medium.append([star(n, Between(random, 1, n))])

    return Calls([
        [[[2, 1], [3, 2]]],
        [[[1, 3], [2, 3]]],
        [[[1, 2], [3, 1], [1, 4]]],
        [[[4, 1], [2, 4], [4, 3]]],
        *medium,
        [star(10000, Between(random, 1, 10000))],
        [star(50000, 1)],
        [star(50000, 50000)],
        [star(50000, Between(random, 1, 50000))],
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
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def chain_with_leaves(n: int) -> list[int]:
        m = (n + 1) // 2
        return [v - 1 if v < m else v - m for v in range(n)]

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def company(parent: list[int], least: int, most: int) -> list[object]:
        n = len(parent)
        label = labels(n, 0, False)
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
        company(random_shape(10), 1, 9),
        *(company(random_shape(Between(random, 100, 5000)), 0, 1000) for _ in range(4)),
        [100000, 0, path_shape(100000), [min(99999 - i, 1) * 1000 for i in range(100000)]],
        company(chain_with_leaves(100000), 0, 1000),
        company(random_shape(100000), 0, 1000),
        company(random_shape(100000), 1000, 1000),
    ])


# === SLUG: reorder-routes-to-make-all-paths-lead-to-the-city-zero ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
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

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def edges_of(parent: list[int], label: list[int]) -> list[list[int]]:
        return [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def toward(edges: list[list[int]]) -> list[list[int]]:
        for e in edges:
            e[0], e[1] = e[1], e[0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        return shuffle_edges(edges_of(parent, labels(len(parent), base, keep_root)), True)

    def away(parent: list[int]) -> list[list[int]]:
        return shuffle_edges(edges_of(parent, labels(len(parent), 0, True)), False)

    medium = []
    for _ in range(4):
        n = Between(random, 10, 5000)
        medium.append([n, tree(random_shape(n), 0, False)])

    return Calls([
        [2, [[0, 1]]],
        [2, [[1, 0]]],
        [10, toward(away(star_shape(10)))],
        [10, away(star_shape(10))],
        [10, away(path_shape(10))],
        *medium,
        [50000, tree(path_shape(50000), 0, True)],
        [50000, tree(random_shape(50000), 0, False)],
        [50000, tree(chain_with_leaves(50000), 0, True)],
        [50000, away(random_shape(50000))],
    ])


# === SLUG: cf-862-b ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32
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

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def edge_lines(n: int, edges: list[list[int]]) -> str:
        return f"{n}\n" + "".join(f"{e[0]} {e[1]}\n" for e in edges)

    def make_input(parent: list[int]) -> str:
        return edge_lines(len(parent), tree(parent, 1, False))

    return [
        "1\n",
        "2\n2 1\n",
        make_input(star_shape(10)),
        make_input(path_shape(10)),
        *(make_input(random_shape(Between(random, 10, 5000))) for _ in range(4)),
        make_input(path_shape(100000)),
        make_input(random_shape(100000)),
        make_input(chain_with_leaves(100000)),
        make_input(random_shape(50000)),
    ]


# === SLUG: cf-1676-g ===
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


# === SLUG: count-nodes-with-the-highest-score ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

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

    def parents_of(parent: list[int], label: list[int]) -> list[int]:
        parents = [0] * len(parent)
        for v, p in enumerate(parent):
            parents[label[v]] = -1 if p == -1 else label[p]
        return parents

    def make_input(parent: list[int]) -> list[object]:
        return [parents_of(parent, labels(len(parent), 0, True))]

    return Calls([
        [[-1, 0]],
        [[-1, 0, 0]],
        make_input(path_shape(5)),
        [heap_shape(7)],
        make_input(random_binary(10)),
        *(make_input(random_binary(Between(random, 100, 5000))) for _ in range(4)),
        make_input(path_shape(100000)),
        make_input(heap_shape(100000)),
        make_input(random_binary(100000)),
    ])


# === SLUG: cf-1843-d ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32, Tests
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

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def rooted(parent: list[int]) -> list[list[int]]:
        return tree(parent, 1, True)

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
        small_cases.append(apple_test(n, tree(random_shape(n), 1, False), Between(random, 1, 10), vertex(n)))

    medium_batches = []
    for _ in range(3):
        batch = []
        for _ in range(Between(random, 2, 5)):
            n = Between(random, 10, 5000)
            batch.append(apple_test(n, tree(random_shape(n), 1, False), Between(random, 1, 5000), vertex(n)))
        medium_batches.append(Tests(batch))

    return [
        "1\n2\n1 2\n4\n1 1\n1 2\n2 1\n2 2\n",
        "1\n3\n2 1\n3 2\n9\n1 1\n1 2\n1 3\n2 1\n2 2\n2 3\n3 1\n3 2\n3 3\n",
        Tests(small_cases),
        *medium_batches,
        Tests([apple_test(50000, rooted(path_shape(50000)), 50000, vertex(50000))]),
        # In the star tree, half of the query vertices hit center 1.
        Tests([apple_test(50000, rooted(star_shape(50000)), 50000, lambda: max(Between(random, -50000, 50000), 1))]),
        Tests([apple_test(50000, tree(random_shape(50000), 1, False), 50000, vertex(50000))]),
        Tests([apple_test(50000, rooted(chain_with_leaves(50000)), 50000, vertex(50000))]),
    ]


# === SLUG: minimum-fuel-cost-to-report-to-the-capital ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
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

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def capital(parent: list[int]) -> list[list[int]]:
        return tree(parent, 0, True)

    medium = []
    for _ in range(4):
        n = Between(random, 10, 5000)
        medium.append([tree(random_shape(n), 0, False), Between(random, 1, n)])

    return Calls([
        [[], Between(random, 1, 100000)],
        [[[1, 0]], 1],
        [capital(star_shape(10)), 1],
        [capital(star_shape(10)), 100000],
        [capital(path_shape(10)), 1],
        *medium,
        [capital(path_shape(50000)), 1],
        [tree(random_shape(50000), 0, False), Between(random, 1, 100000)],
        [capital(chain_with_leaves(50000)), 2],
    ])


# === SLUG: maximum-number-of-k-divisible-components ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def chain_with_leaves(n: int) -> list[int]:
        m = (n + 1) // 2
        return [v - 1 if v < m else v - m for v in range(n)]

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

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
        return [n, tree(parent, 0, False), divisible(values, k), k]

    return Calls([
        [1, [], [Between(random, 0, 1_000_000_000)], 1],
        make_input(random_shape(8), 1_000_000_000, 1),
        make_input(random_shape(10), 0, Between(random, 1, 1_000_000_000)),
        make_input(random_shape(10), 20, Between(random, 2, 10)),
        *(
            make_input(random_shape(Between(random, 100, 5000)), 1_000_000_000, Between(random, 2, 100))
            for _ in range(4)
        ),
        make_input(path_shape(30000), 5, 3),
        make_input(random_shape(30000), 1_000_000_000, 1_000_000_000),
        make_input(chain_with_leaves(30000), 13, 7),
        make_input(random_shape(30000), 0, 1_000_000_000),
    ])


# === SLUG: cf-1900-c ===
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


# === SLUG: maximum-score-after-applying-operations-on-a-tree ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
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

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def make_input(parent: list[int], most: int) -> list[object]:
        return [tree(parent, 0, True), [Between(random, 1, most) for _ in range(len(parent))]]

    def star_values(root: int, most: int) -> list[object]:
        values = [Between(random, 1, most) for _ in range(10)]
        values[0] = root
        return [tree(star_shape(10), 0, True), values]

    return Calls([
        make_input(path_shape(2), 1_000_000_000),
        star_values(1, 1_000_000_000),
        star_values(1_000_000_000, 10),
        make_input(path_shape(10), 1_000_000_000),
        make_input(random_shape(10), 10),
        *(make_input(random_shape(Between(random, 100, 5000)), 1_000_000_000) for _ in range(4)),
        make_input(path_shape(20000), 1_000_000_000),
        make_input(random_shape(20000), 1_000_000_000),
        make_input(chain_with_leaves(20000), 3),
    ])


# === SLUG: minimum-increments-to-equalize-leaf-paths ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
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

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def make_input(parent: list[int], cost_fn) -> list[object]:
        n = len(parent)
        return [n, tree(parent, 0, True), [cost_fn() for _ in range(n)]]

    def up_to(most: int):
        return lambda: Between(random, 1, most)

    equal = Between(random, 1, 1_000_000_000)
    return Calls([
        make_input(path_shape(2), up_to(1_000_000_000)),
        make_input(star_shape(10), lambda: equal),
        make_input(star_shape(10), up_to(1_000_000_000)),
        make_input(path_shape(10), up_to(1_000_000_000)),
        make_input(random_shape(10), up_to(3)),
        *(
            make_input(random_shape(Between(random, 100, 5000)), up_to(most))
            for most in (3, 3, 1_000_000_000, 1_000_000_000)
        ),
        make_input(path_shape(50000), up_to(1_000_000_000)),
        make_input(random_shape(50000), up_to(3)),
        make_input(chain_with_leaves(50000), up_to(1_000_000_000)),
    ])


# === SLUG: cf-1528-a ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32, Tests
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def chain_with_leaves(n: int) -> list[int]:
        m = (n + 1) // 2
        return [v - 1 if v < m else v - m for v in range(n)]

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def star(n: int, center: int) -> list[list[int]]:
        edges = [[center, v] for v in range(1, n + 1) if v != center]
        return shuffle_edges(edges, True)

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
        return tree(random_shape(n), 1, False)

    return [
        Tests([segment_test(tree(path_shape(2), 1, False), lambda: same)]),
        Tests([segment_test(tree(path_shape(2), 1, False), lambda: (1, 1_000_000_000))]),
        Tests([segment_test(star(4, Between(random, 1, 4)), segment(100))]),
        Tests([segment_test(tree(path_shape(3), 1, False), segment(100))]),
        Tests([segment_test(random_tree(Between(random, 2, 20)), segment(20)) for _ in range(250)]),
        *(
            Tests([segment_test(random_tree(Between(random, 10, 5000)), segment(1_000_000_000)) for _ in range(10)])
            for _ in range(3)
        ),
        Tests([
            segment_test(tree(path_shape(30000), 1, True), segment(1_000_000_000)),
            segment_test(random_tree(30000), segment(1_000_000_000)),
        ]),
        Tests([segment_test(star(60000, 1), segment(1_000_000_000))]),
        Tests([segment_test(tree(chain_with_leaves(60000), 1, True), segment(1_000_000_000))]),
        Tests([segment_test(random_tree(30000), point) for _ in range(2)]),
    ]


# === SLUG: longest-path-with-different-adjacent-characters ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, RandomText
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

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def parents_of(parent: list[int], label: list[int]) -> list[int]:
        parents = [0] * len(parent)
        for v, p in enumerate(parent):
            parents[label[v]] = -1 if p == -1 else label[p]
        return parents

    def make_input(parent: list[int], letter_fn) -> list[object]:
        label = labels(len(parent), 0, True)
        chars = [""] * len(parent)
        for v in range(len(parent)):
            chars[label[v]] = letter_fn(v)
        return [parents_of(parent, label), "".join(chars)]

    def any_of(alphabet: str):
        return lambda _v: RandomText(random, 1, alphabet)

    def alternate(v: int) -> str:
        return "ab"[v % 2]

    return Calls([
        [[-1], RandomText(random, 1, "abcdefghijklmnopqrstuvwxyz")],
        make_input(path_shape(10), lambda _v: "q"),
        make_input(path_shape(10), alternate),
        make_input(star_shape(10), lambda v: "zab"[min(v, 1) * Between(random, 1, 2)]),
        make_input(random_shape(10), any_of("ab")),
        *(
            make_input(random_shape(Between(random, 100, 5000)), any_of(alphabet))
            for alphabet in ("ab", "ab", "abc", "abc")
        ),
        make_input(path_shape(100000), alternate),
        make_input(random_shape(100000), any_of("ab")),
        make_input(chain_with_leaves(100000), any_of("abcdefghijklmnopqrstuvwxyz")),
    ])


# === SLUG: cf-1905-b ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32, Tests
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def star(n: int, center: int) -> list[list[int]]:
        edges = [[center, v] for v in range(1, n + 1) if v != center]
        return shuffle_edges(edges, True)

    def edge_lines(n: int, edges: list[list[int]]) -> str:
        return f"{n}\n" + "".join(f"{e[0]} {e[1]}\n" for e in edges)

    def make_input(parent: list[int]) -> str:
        return edge_lines(len(parent), tree(parent, 1, False))

    return [
        Tests([make_input(path_shape(2))]),
        Tests([edge_lines(10, star(10, Between(random, 1, 10)))]),
        Tests([make_input(path_shape(10))]),
        Tests([make_input(random_shape(Between(random, 2, 10))) for _ in range(10000)]),
        *(
            Tests([make_input(random_shape(Between(random, 10, 5000))) for _ in range(Between(random, 2, 5))])
            for _ in range(4)
        ),
        Tests([make_input(random_shape(10000)) for _ in range(10)]),
        Tests([edge_lines(100000, star(100000, Between(random, 1, 100000)))]),
        Tests([make_input(path_shape(100000))]),
        Tests([make_input(random_shape(100000))]),
    ]


# === SLUG: cf-690-c2 ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def chain_with_leaves(n: int) -> list[int]:
        m = (n + 1) // 2
        return [v - 1 if v < m else v - m for v in range(n)]

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def star(n: int, center: int) -> list[list[int]]:
        edges = [[center, v] for v in range(1, n + 1) if v != center]
        return shuffle_edges(edges, True)

    def make_input(n: int, edges: list[list[int]]) -> str:
        return f"{n} {n - 1}\n" + "".join(f"{e[0]} {e[1]}\n" for e in edges)

    def shaped(parent: list[int]) -> str:
        return make_input(len(parent), tree(parent, 1, False))

    return [
        shaped(path_shape(2)),
        make_input(10, star(10, 1)),
        make_input(10, star(10, Between(random, 2, 10))),
        shaped(path_shape(10)),
        "7 6\n2 1\n1 3\n4 2\n2 5\n6 3\n5 7\n",
        shaped(random_shape(10)),
        *(shaped(random_shape(Between(random, 100, 5000))) for _ in range(3)),
        shaped(path_shape(100000)),
        shaped(random_shape(100000)),
        shaped(chain_with_leaves(100000)),
    ]


# === SLUG: minimum-height-trees ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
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

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def make_input(parent: list[int]) -> list[object]:
        return [len(parent), tree(parent, 0, False)]

    return Calls([
        [1, []],
        make_input(path_shape(2)),
        make_input(star_shape(10)),
        make_input(path_shape(9)),
        make_input(path_shape(10)),
        make_input(random_shape(10)),
        *(make_input(random_shape(Between(random, 100, 5000))) for _ in range(4)),
        make_input(path_shape(20000)),
        make_input(random_shape(20000)),
        make_input(chain_with_leaves(20000)),
    ])


# === SLUG: most-profitable-path-in-a-tree ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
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

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def game(parent: list[int], at: int) -> list[object]:
        label = labels(len(parent), 0, True)
        amount = [2 * Between(random, -5000, 5000) for _ in range(len(parent))]
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return [shuffle_edges(edges, True), label[at], amount]

    def leaf(parent: list[int]) -> list[object]:
        return game(parent, len(parent) - 1)

    medium = []
    for _ in range(4):
        n = Between(random, 100, 5000)
        medium.append(game(random_shape(n), Between(random, 1, n - 1)))

    return Calls([
        leaf(path_shape(2)),
        leaf(path_shape(5)),
        leaf(path_shape(6)),
        game(star_shape(10), Between(random, 1, 9)),
        game(random_shape(10), Between(random, 1, 9)),
        *medium,
        leaf(path_shape(50000)),
        leaf(random_shape(50000)),
        leaf(chain_with_leaves(50000)),
    ])


# === SLUG: find-minimum-diameter-after-merging-two-trees ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def star_shape(n: int) -> list[int]:
        return [min(v, 1) - 1 for v in range(n)]

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def edges_for(parent: list[int]) -> list[list[int]]:
        label = labels(len(parent), 0, False)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def random_edges(n: int) -> list[list[int]]:
        return edges_for(random_shape(n))

    return Calls([
        [[], []],
        [[], edges_for(path_shape(10))],
        [edges_for(star_shape(Between(random, 2, 10))), edges_for(star_shape(Between(random, 2, 10)))],
        [edges_for(path_shape(5)), edges_for(path_shape(7))],
        [edges_for(path_shape(4)), edges_for(path_shape(6))],
        [random_edges(10), random_edges(10)],
        *(
            [random_edges(Between(random, 100, 5000)), random_edges(Between(random, 100, 5000))]
            for _ in range(3)
        ),
        [edges_for(path_shape(30000)), edges_for(path_shape(30000))],
        [random_edges(30000), random_edges(30000)],
        [edges_for(path_shape(30000)), edges_for(star_shape(30000))],
    ])


# === SLUG: minimize-the-total-price-of-the-trips ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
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

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def make_case(parent: list[int], m: int) -> list[object]:
        n = len(parent)
        edges = tree(parent, 0, False)
        price = [2 * Between(random, 1, 500) for _ in range(n)]
        trips = [[Between(random, 0, n - 1), Between(random, 0, n - 1)] for _ in range(m)]
        return [n, edges, price, trips]

    return Calls([
        [1, [], [2], [[0, 0]]],
        [2, [[0, 1]], [2, 2], [[0, 0]]],
        [4, [[0, 1], [1, 2], [1, 3]], [2, 2, 10, 6], [[0, 3], [2, 1], [2, 3]]],
        make_case(path_shape(6), 10),
        make_case(star_shape(8), 15),
        make_case(random_shape(12), 20),
        make_case(random_shape(20), 40),
        make_case(path_shape(35), 60),
        make_case(star_shape(50), 100),
        make_case(random_shape(50), 100),
        make_case(chain_with_leaves(50), 100),
    ])


# === SLUG: cf-161-d ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32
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

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def make_case(parent: list[int], k: int) -> str:
        edges = tree(parent, 1, False)
        return f"{len(parent)} {k}\n" + "".join(f"{e[0]} {e[1]}\n" for e in edges)

    return [
        "1 1\n",
        "2 1\n1 2\n",
        "2 2\n1 2\n",
        "5 2\n1 2\n2 3\n3 4\n2 5\n",
        "5 3\n1 2\n2 3\n3 4\n4 5\n",
        make_case(star_shape(10), 2),
        make_case(path_shape(20), 5),
        make_case(random_shape(50), 6),
        make_case(random_shape(250), 15),
        make_case(chain_with_leaves(500), 25),
        make_case(random_shape(1500), 60),
        make_case(path_shape(2000), 150),
    ]


# === SLUG: cf-815-c ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32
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
        make_case(star_shape(6), 25, 20),
        make_case(path_shape(8), 30, 15),
        make_case(random_shape(15), 100, 30),
        make_case(random_shape(40), 500, 50),
        make_case(star_shape(80), 2000, 100),
        make_case(chain_with_leaves(150), 5000, 200),
        make_case(random_shape(350), 1_000_000_000, 1_000_000_000),
    ]
