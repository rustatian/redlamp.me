# === SLUG: fruits-into-baskets-iii ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32
    random = Mulberry32(seed)
    out = [
        "[[5],[5]]",
        "[[6],[5]]",
        "[[1,1,1,1],[1,1,1,1]]",
        "[[1000000000,1000000000],[999999999,1000000000]]",
        "[[5,4,3,2,1],[1,2,3,4,5]]",
        "[[2,3,4,5,6],[6,5,4,3,2]]",
    ]
    for n in (15, 60, 250, 1200):
        out.append(Call(List(random, n, 1, 2000), List(random, n, 1, 2000)))
    # Place small baskets first and large baskets last to stress linear scans.
    anti_fruits = [1_000_000_000] * 4000 + [1] * 4000
    anti_baskets = [1] * 7000 + [1_000_000_000] * 1000
    out.append(Call(anti_fruits, anti_baskets))
    return out


# === SLUG: peaks-in-array ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, List, Mulberry32
    random = Mulberry32(seed)
    out = [
        "[[1,5,1],[[1,0,2],[1,0,1],[1,1,1],[2,1,1],[1,0,2]]]",
        "[[5,4,3,2,1],[[1,0,4],[2,2,10],[1,0,4],[1,1,3],[1,2,4]]]",
        "[[1,2,1,2,1,2,1],[[1,0,6],[1,1,5],[2,3,1],[1,0,6]]]",
        "[[3,3,3,3],[[1,0,3],[2,1,5],[1,0,3],[2,2,5],[1,0,3]]]",
    ]
    for n, q in ((12, 30), (50, 120), (200, 300), (800, 800), (2000, 1500), (4000, 2500)):
        nums = List(random, n, 1, 50)
        queries: list[list[int]] = []
        for i in range(q):
            if i == q - 1 or Between(random, 0, 1) == 0:
                left = Between(random, 0, n - 1)
                right = Between(random, left, n - 1)
                queries.append([1, left, right])
            else:
                queries.append([2, Between(random, 0, n - 1), Between(random, 1, 50)])
        out.append(Call(nums, queries))
    return out


# === SLUG: count-of-smaller-numbers-after-self ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32
    random = Mulberry32(seed)
    out = [
        "[[0]]",
        "[[10000,-10000,0,10000,-10000]]",
        "[[1,2,3,4,5]]",
        "[[5,4,3,2,1]]",
        "[[0,0,0,0,0]]",
        "[[-5,-10,-5,-10]]",
    ]
    for n in (10, 40, 200, 1000, 3000):
        out.append(Call(List(random, n, -10000, 10000)))
    return out


# === SLUG: cf-1234-d ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32, RandomText
    random = Mulberry32(seed)
    alphabet = "abcdefghijklmnopqrstuvwxyz"
    out = [
        "a\n2\n2 1 1\n1 1 z\n",
        "abcdefghijklmnopqrstuvwxyz\n3\n2 1 26\n1 1 b\n2 1 26\n",
        "zzzzz\n4\n2 1 5\n1 3 a\n2 2 4\n2 1 5\n",
        "abacabadabacaba\n5\n2 1 15\n1 8 a\n2 1 15\n1 4 c\n2 1 7\n",
    ]
    for n, q in ((15, 25), (80, 120), (300, 400), (1000, 1000), (2500, 2000), (4000, 2500)):
        parts = [f"{RandomText(random, n, alphabet)}\n{q}\n"]
        for i in range(q):
            if i == q - 1 or Between(random, 0, 1) == 0:
                left = Between(random, 1, n)
                right = Between(random, left, n)
                parts.append(f"2 {left} {right}\n")
            else:
                pos = Between(random, 1, n)
                ch = alphabet[Between(random, 0, 25)]
                parts.append(f"1 {pos} {ch}\n")
        out.append("".join(parts))
    return out


# === SLUG: cf-339-d ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32
    random = Mulberry32(seed)
    max_val = (1 << 30) - 1
    out = [
        "1 2\n0 0\n1 5\n2 3\n",
        "1 2\n1073741823 0\n1 0\n2 1073741823\n",
        "3 3\n1 2 3 4 5 6 7 8\n1 8\n8 1\n4 15\n",
        "2 3\n7 7 7 7\n2 0\n4 0\n1 0\n",
    ]
    for n, m in ((4, 30), (6, 100), (8, 300), (10, 800), (12, 2000), (13, 4000)):
        size = 1 << n
        parts = [f"{n} {m}\n{Join(List(random, size, 0, max_val))}\n"]
        parts.extend(f"{Between(random, 1, size)} {Between(random, 0, max_val)}\n" for _ in range(m))
        out.append("".join(parts))
    return out


# === SLUG: longest-increasing-subsequence-ii ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32
    random = Mulberry32(seed)
    out = [
        "[[1],1]",
        "[[5,4,3,2,1],10]",
        "[[1,2,3,4,5],1]",
        "[[1,1,1,1],5]",
        "[[1,100000],100000]",
        "[[1,100000],99998]",
    ]
    for n, max_v, k in ((15, 20, 3), (60, 50, 5), (300, 500, 20), (1500, 3000, 200), (5000, 10000, 500)):
        out.append(Call(List(random, n, 1, max_v), k))
    return out


# === SLUG: create-sorted-array-through-instructions ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32
    random = Mulberry32(seed)
    out = [
        "[[1]]",
        "[[5,5,5,5,5]]",
        "[[1,2,3,4,5,6]]",
        "[[6,5,4,3,2,1]]",
        "[[100000,1,50000,25000,75000]]",
    ]
    for n, max_v in ((12, 10), (50, 25), (250, 100), (1000, 2000), (3000, 50000)):
        out.append(Call(List(random, n, 1, max_v)))
    # Total raw cost equals 32000 * 31999 = 1_023_968_000 > 10^9 + 7 to test the modulo step.
    mod_case: list[int] = []
    for k in range(32000):
        mod_case.append(k + 1)
        mod_case.append(100000 - k)
    out.append(Call(mod_case))
    return out


# === SLUG: cf-380-c ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32, RandomText
    random = Mulberry32(seed)
    out = [
        "(\n1\n1 1\n",
        ")\n1\n1 1\n",
        "()()\n3\n1 4\n2 3\n1 3\n",
        ")((())(\n4\n1 7\n2 6\n1 4\n3 7\n",
        "(((())))\n3\n1 8\n2 7\n1 4\n",
    ]
    for n, m in ((16, 25), (80, 100), (300, 300), (1500, 1000), (4000, 2500), (8000, 4000)):
        parts = [f"{RandomText(random, n, '()')}\n{m}\n"]
        for _ in range(m):
            left = Between(random, 1, n)
            right = Between(random, left, n)
            parts.append(f"{left} {right}\n")
        out.append("".join(parts))
    return out


# === SLUG: handling-sum-queries-after-update ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, List, Mulberry32
    random = Mulberry32(seed)
    out = [
        "[[0],[1000000000],[[1,0,0],[2,1000000,0],[3,0,0]]]",
        "[[1,1,1,1],[1,2,3,4],[[1,0,3],[2,5,0],[3,0,0],[1,1,2],[2,10,0],[3,0,0]]]",
        "[[0,1,0,1,0],[10,20,30,40,50],[[1,0,2],[1,2,4],[2,3,0],[3,0,0]]]",
        "[[1,0],[5,5],[[1,0,1],[1,0,1],[2,7,0],[3,0,0]]]",
    ]
    for n, q in ((12, 25), (50, 100), (250, 300), (1000, 1000), (2500, 2000), (4000, 3000)):
        n1 = List(random, n, 0, 1)
        n2 = List(random, n, 0, 1_000_000)
        queries: list[list[int]] = []
        for i in range(q):
            if i == q - 1:
                queries.append([3, 0, 0])
                continue
            kind = Between(random, 0, 2)
            if kind == 0:
                left = Between(random, 0, n - 1)
                right = Between(random, left, n - 1)
                queries.append([1, left, right])
            elif kind == 1:
                queries.append([2, Between(random, 0, 1000), 0])
            else:
                queries.append([3, 0, 0])
        out.append(Call(n1, n2, queries))
    return out


# === SLUG: cf-356-a ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32
    random = Mulberry32(seed)
    out = [
        "2 1\n1 2 1\n",
        "2 1\n1 2 2\n",
        "5 2\n2 4 3\n1 5 5\n",
        "6 3\n1 3 2\n4 6 5\n1 6 2\n",
    ]
    for n in (10, 40, 200, 1000, 2500, 5000):
        alive = list(range(1, n + 1))
        fights: list[tuple[int, int, int]] = []
        while len(alive) > 1:
            l_idx = Between(random, 0, len(alive) - 2)
            max_span = min(len(alive) - 1 - l_idx, max(1, len(alive) // 3))
            r_idx = l_idx + Between(random, 1, max_span)
            w_idx = Between(random, l_idx, r_idx)
            left, right, winner = alive[l_idx], alive[r_idx], alive[w_idx]
            fights.append((left, right, winner))
            alive = [k for k in alive if k < left or k > right or k == winner]
        parts = [f"{n} {len(fights)}\n"]
        parts.extend(f"{left} {right} {winner}\n" for left, right, winner in fights)
        out.append("".join(parts))
    return out


# === SLUG: cf-52-c ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32
    random = Mulberry32(seed)
    out = [
        "3\n1 2 3\n0\n",
        "1\n-1000000\n3\n0 0\n0 0 -1000000\n0 0\n",
        "3\n10 20 30\n4\n2 0 -15\n0 2\n1 0 5\n2 1\n",
        "5\n5 4 3 2 1\n4\n3 1 10\n0 4\n4 0 -20\n2 3\n",
        "6\n0 0 0 0 0 0\n5\n0 5 -1000000\n0 5 -1000000\n4 1 500000\n0 5\n4 1\n",
    ]
    for n, m in ((10, 25), (40, 100), (200, 300), (1000, 1000), (2500, 2000), (4000, 3000)):
        parts = [f"{n}\n{Join(List(random, n, -1000, 1000))}\n{m}\n"]
        for i in range(m):
            lf = Between(random, 0, n - 1)
            rg = Between(random, 0, n - 1)
            if i == m - 1 or Between(random, 0, 1) == 0:
                parts.append(f"{lf} {rg}\n")
            else:
                parts.append(f"{lf} {rg} {Between(random, -1000, 1000)}\n")
        out.append("".join(parts))
    return out
