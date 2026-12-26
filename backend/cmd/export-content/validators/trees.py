# === SLUG: find-center-of-star-graph ===
def validate(raw_input: str) -> None:
    from constraints import EdgePairs, Need, parse_call_args
    args = parse_call_args(raw_input, 1)
    raw_edges = args[0]
    Need(isinstance(raw_edges, (list, tuple)) and 2 <= len(raw_edges) < 100_000)
    n = len(raw_edges) + 1
    edges = EdgePairs(raw_edges, n - 1, 1, n)
    degree = [0] * (n + 1)
    for u, v in edges:
        degree[u] += 1
        degree[v] += 1
    centers = 0
    for d in degree[1:]:
        if d == n - 1:
            centers += 1
        else:
            Need(d == 1)
    Need(centers == 1)


# === SLUG: cf-1843-c ===
def validate(raw_input: str) -> None:
    from constraints import DIGITS, Need, Reader
    r = Reader(raw_input)
    for _ in range(r.Int(1, 10_000)):
        tok = r.Word(DIGITS, 1, 17)
        Need(not tok.startswith("0"))
        n = int(tok)
        Need(n <= 10_000_000_000_000_000)
    r.End()


# === SLUG: time-needed-to-inform-all-employees ===
def validate(raw_input: str) -> None:
    from constraints import CheckParentTree, Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 4)
    n = Int(args[0], 1, 100_000)
    head = Int(args[1], 0, n - 1)
    manager = Ints(args[2], n, n, -1, n - 1)
    inform = Ints(args[3], n, n, 0, 1_000)
    CheckParentTree(manager, head)
    has_child = [False] * n
    for p in manager:
        if p != -1:
            has_child[p] = True
    for v in range(n):
        Need(has_child[v] or inform[v] == 0)


# === SLUG: reorder-routes-to-make-all-paths-lead-to-the-city-zero ===
def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, parse_call_args
    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 2, 50_000)
    roads = EdgePairs(args[1], n - 1, 0, n - 1)
    CheckTree(n, roads, 0)


# === SLUG: cf-862-b ===
def validate(raw_input: str) -> None:
    from constraints import CheckTree, Reader
    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    edges = [(r.Int(1, n), r.Int(1, n)) for _ in range(n - 1)]
    CheckTree(n, edges, 1)
    r.End()


# === SLUG: cf-1676-g ===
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
        s = r.Word("BW", 1)
        Need(len(s) == n)
    r.End()


# === SLUG: count-nodes-with-the-highest-score ===
def validate(raw_input: str) -> None:
    from constraints import CheckParentTree, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 1)
    parents = Ints(args[0], 2, 100_000, -1, 99_999)
    n = len(parents)
    CheckParentTree(parents, 0)
    deg = [0] * n
    for p in parents:
        if p != -1:
            deg[p] += 1
            Need(deg[p] <= 2)


# === SLUG: cf-1843-d ===
def validate(raw_input: str) -> None:
    from constraints import CheckTree, Need, Reader
    r = Reader(raw_input)
    vertices = 0
    queries = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(2, 200_000)
        vertices += n
        Need(vertices <= 200_000)
        edges = [(r.Int(1, n), r.Int(1, n)) for _ in range(n - 1)]
        CheckTree(n, edges, 1)
        q = r.Int(1, 200_000)
        queries += q
        Need(queries <= 200_000)
        for _ in range(q):
            r.Int(1, n)
            r.Int(1, n)
    r.End()


# === SLUG: minimum-fuel-cost-to-report-to-the-capital ===
def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    raw_roads = args[0]
    Need(isinstance(raw_roads, (list, tuple)) and len(raw_roads) < 100_000)
    n = len(raw_roads) + 1
    roads = EdgePairs(raw_roads, n - 1, 0, n - 1)
    Int(args[1], 1, 100_000)
    CheckTree(n, roads, 0)


# === SLUG: maximum-number-of-k-divisible-components ===
def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 4)
    n = Int(args[0], 1, 30_000)
    edges = EdgePairs(args[1], n - 1, 0, n - 1)
    values = Ints(args[2], n, n, 0, 1_000_000_000)
    k = Int(args[3], 1, 1_000_000_000)
    CheckTree(n, edges, 0)
    Need(sum(values) % k == 0)


# === SLUG: cf-1900-c ===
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


# === SLUG: maximum-score-after-applying-operations-on-a-tree ===
def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    raw_edges = args[0]
    Need(isinstance(raw_edges, (list, tuple)) and 1 <= len(raw_edges) < 20_000)
    n = len(raw_edges) + 1
    edges = EdgePairs(raw_edges, n - 1, 0, n - 1)
    Ints(args[1], n, n, 1, 1_000_000_000)
    CheckTree(n, edges, 0)


# === SLUG: minimum-increments-to-equalize-leaf-paths ===
def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, Ints, parse_call_args
    args = parse_call_args(raw_input, 3)
    n = Int(args[0], 2, 100_000)
    edges = EdgePairs(args[1], n - 1, 0, n - 1)
    Ints(args[2], n, n, 1, 1_000_000_000)
    CheckTree(n, edges, 0)


# === SLUG: cf-1528-a ===
def validate(raw_input: str) -> None:
    from constraints import CheckTree, Need, Reader
    r = Reader(raw_input)
    vertices = 0
    for _ in range(r.Int(1, 250)):
        n = r.Int(2, 100_000)
        vertices += n
        Need(vertices <= 200_000)
        for _ in range(n):
            lo = r.Int(1, 1_000_000_000)
            r.Int(lo, 1_000_000_000)
        edges = [(r.Int(1, n), r.Int(1, n)) for _ in range(n - 1)]
        CheckTree(n, edges, 1)
    r.End()


# === SLUG: longest-path-with-different-adjacent-characters ===
def validate(raw_input: str) -> None:
    from constraints import CheckParentTree, Ints, Need, Str, parse_call_args
    args = parse_call_args(raw_input, 2)
    parents = Ints(args[0], 1, 100_000, -1, 99_999)
    n = len(parents)
    s = Str(args[1], "abcdefghijklmnopqrstuvwxyz", 1)
    Need(len(s) == n)
    CheckParentTree(parents, 0)


# === SLUG: cf-1905-b ===
def validate(raw_input: str) -> None:
    from constraints import CheckTree, Need, Reader
    r = Reader(raw_input)
    vertices = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(2, 100_000)
        vertices += n
        Need(vertices <= 100_000)
        edges = [(r.Int(1, n), r.Int(1, n)) for _ in range(n - 1)]
        CheckTree(n, edges, 1)
    r.End()


# === SLUG: cf-690-c2 ===
def validate(raw_input: str) -> None:
    from constraints import CheckTree, Need, Reader
    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    m = r.Int(1, 100_000)
    Need(m == n - 1)
    edges = [(r.Int(1, n), r.Int(1, n)) for _ in range(n - 1)]
    r.End()
    CheckTree(n, edges, 1)


# === SLUG: minimum-height-trees ===
def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, parse_call_args
    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 1, 20_000)
    edges = EdgePairs(args[1], n - 1, 0, n - 1)
    CheckTree(n, edges, 0)


# === SLUG: most-profitable-path-in-a-tree ===
def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 3)
    raw_edges = args[0]
    Need(isinstance(raw_edges, (list, tuple)) and 1 <= len(raw_edges) < 100_000)
    n = len(raw_edges) + 1
    edges = EdgePairs(raw_edges, n - 1, 0, n - 1)
    Int(args[1], 1, n - 1)
    amount = Ints(args[2], n, n, -10_000, 10_000)
    for a in amount:
        Need(a % 2 == 0)
    CheckTree(n, edges, 0)


# === SLUG: find-minimum-diameter-after-merging-two-trees ===
def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    for arg in args:
        Need(isinstance(arg, (list, tuple)) and len(arg) < 100_000)
        n = len(arg) + 1
        edges = EdgePairs(arg, n - 1, 0, n - 1)
        CheckTree(n, edges, 0)


# === SLUG: minimize-the-total-price-of-the-trips ===
def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, Ints, Need, Pairs, parse_call_args
    args = parse_call_args(raw_input, 4)
    n = Int(args[0], 1, 50)
    edges = EdgePairs(args[1], n - 1, 0, n - 1)
    CheckTree(n, edges, 0)
    price = Ints(args[2], n, n, 2, 1_000)
    for p in price:
        Need(p % 2 == 0)
    Pairs(args[3], 1, 100, 0, n - 1)


# === SLUG: cf-161-d ===
def validate(raw_input: str) -> None:
    from constraints import CheckTree, Reader
    r = Reader(raw_input)
    n = r.Int(1, 50_000)
    r.Int(1, 500)
    edges = [(r.Int(1, n), r.Int(1, n)) for _ in range(n - 1)]
    r.End()
    CheckTree(n, edges, 1)


# === SLUG: cf-815-c ===
def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    n = r.Int(1, 5_000)
    r.Int(1, 1_000_000_000)
    for i in range(n):
        ci = r.Int(2, 1_000_000_000)
        r.Int(1, ci - 1)
        if i > 0:
            r.Int(1, i)
    r.End()
