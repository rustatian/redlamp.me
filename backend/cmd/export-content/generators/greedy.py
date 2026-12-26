# === SLUG: assign-cookies ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Calls, List, Mulberry32
    random = Mulberry32(seed)
    max_int32 = 2_147_483_647
    inputs = Calls([
        [[1], []],
        [[5], [5]],
        [[5], [4]],
        [[1, 3], [1, 3]],
        [[2, 3, 5], [1, 2, 4]],
        [[max_int32, 1], [1, max_int32 - 1, max_int32]],
    ])
    for n, m in ((3, 0), (5, 5), (12, 8), (50, 80), (500, 400), (5000, 5000)):
        hi = 10000 if n >= 500 else 20
        inputs.append(Call(List(random, n, 1, hi), List(random, m, 1, hi)))
    return inputs


# === SLUG: maximum-units-on-a-truck ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[[1, 1]], 1],
        [[[5, 10]], 3],
        [[[2, 3], [4, 1]], 10],
        [[[1, 5], [2, 3], [3, 3]], 4],
        [[[1000, 1000], [1000, 999]], 1_000_000],
    ])
    for n in (2, 5, 10, 40, 200, 1000):
        boxes = [[Between(random, 1, 1000), Between(random, 1, 1000)] for _ in range(n)]
        truck = Between(random, 1, n * 600)
        inputs.append(Call(boxes, min(truck, 1_000_000)))
    return inputs


# === SLUG: best-time-to-buy-and-sell-stock-ii ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Calls, List, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[0]],
        [[5, 5, 5, 5]],
        [[0, 10000]],
        [[10000, 0]],
        [[1, 4, 7]],
        [[3, 1, 4, 1, 5, 9, 2, 6]],
    ])
    for n in (2, 6, 20, 100, 1000, 10000):
        inputs.append(Call(List(random, n, 0, 10000)))
    return inputs


# === SLUG: two-city-scheduling ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[[10, 20], [30, 200]]],
        [[[1, 1], [1, 1]]],
        [[[1000, 1], [1, 1000]]],
        [[[10, 50], [20, 60], [30, 70], [40, 80]]],
        [[[100, 10], [90, 20], [80, 30], [70, 40]]],
    ])
    for n in (2, 6, 10, 20, 50, 100):
        costs = [[Between(random, 1, 1000), Between(random, 1, 1000)] for _ in range(n)]
        inputs.append(Call(costs))
    return inputs


# === SLUG: non-overlapping-intervals ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[[0, 1]]],
        [[[0, 10], [1, 2], [3, 4]]],
        [[[0, 5], [4, 6], [5, 10]]],
        [[[-50000, 0], [0, 50000], [-50000, 50000]]],
        [[[-5, -2], [-3, 1], [0, 2], [2, 4]]],
        [[[1, 4], [2, 3], [3, 5], [4, 6]]],
    ])
    for n in (3, 8, 25, 150, 1000, 10000):
        segs: list[list[int]] = []
        for _ in range(n):
            a = Between(random, -50000, 49999)
            b = min(50000, a + Between(random, 1, 400))
            segs.append([a, b])
        inputs.append(Call(segs))
    return inputs


# === SLUG: jump-game ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[0]],
        [[0, 1]],
        [[1, 0]],
        [[2, 0, 0]],
        [[1, 0, 1, 0]],
        [[2, 5, 0, 0]],
        [[100000, 0, 0, 0, 0]],
    ])
    for n, reachable in ((5, True), (8, False), (30, True), (200, False), (2000, True), (10000, True)):
        if reachable:
            nums = [Between(random, 1, 4) for _ in range(n)]
        else:
            nums = [Between(random, 0, 2) for _ in range(n)]
            if n >= 4:
                cut = n // 2
                nums[cut] = 0
                for i in range(cut):
                    if i + nums[i] > cut:
                        nums[i] = cut - i
        inputs.append(Call(nums))
    return inputs


# === SLUG: partition-labels ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    alphabet = "abcdefghijklmnopqrstuvwxyz"
    inputs = Calls([
        ["a"],
        ["abcde"],
        ["aaaaa"],
        ["abacdd"],
        ["abccaddbeffe"],
        ["zyxwvutsrqponmlkjihgfedcba"],
    ])
    for length, letters in ((4, 3), (12, 6), (40, 10), (120, 20), (300, 26), (500, 26)):
        text = "".join(alphabet[Between(random, 0, letters - 1)] for _ in range(length))
        inputs.append(Call(text))
    return inputs


# === SLUG: gas-station ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, List, Mulberry32
    random = Mulberry32(seed)

    def gas_unique_case(n: int) -> tuple[list[int], list[int]]:
        # Build prefix sums with a unique strict minimum at start so the valid start is unique.
        start = Between(random, 0, n - 1)
        p = [0] * (n + 1)
        if start == 0:
            for i in range(1, n):
                p[i] = Between(random, 1, 200)
        else:
            low = -Between(random, 2, min(500, n + 5))
            for i in range(1, n):
                if i == start:
                    p[i] = low
                else:
                    p[i] = Between(random, low + 1, low + 200)
        gas = [0] * n
        cost = [0] * n
        for i in range(n):
            d = p[i + 1] - p[i]
            if d >= 0:
                base = Between(random, 0, 10000 - d)
                cost[i], gas[i] = base, base + d
            else:
                base = Between(random, 0, 10000 + d)
                gas[i], cost[i] = base, base - d
        return gas, cost

    inputs = Calls([
        [[0], [0]],
        [[0], [1]],
        [[5, 1, 2, 3, 4], [4, 4, 1, 5, 1]],
        [[3, 1, 1], [1, 2, 2]],
        [[1, 2, 3], [2, 3, 4]],
        [[0, 0, 0, 2], [0, 0, 1, 0]],
    ])
    # Add four solvable cases with a unique start and two unsolvable cases.
    for n in (2, 10, 200, 10000):
        g, c = gas_unique_case(n)
        inputs.append(Call(g, c))
    for n in (7, 500):
        g = List(random, n, 0, 50)
        c = List(random, n, 51, 100)
        inputs.append(Call(g, c))
    return inputs
