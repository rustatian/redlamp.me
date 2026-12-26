# === SLUG: climbing-stairs ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32
    random = Mulberry32(seed)
    inputs = [Call(n) for n in (1, 2, 3, 4, 5, 10, 20, 45)]
    for _ in range(4):
        inputs.append(Call(Between(random, 6, 44)))
    return inputs


# === SLUG: min-cost-climbing-stairs ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Calls, List, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[0, 0]],
        [[0, 1]],
        [[1, 0]],
        [[10, 15, 20]],
        [[999, 999, 999, 999]],
        [[1, 100, 1, 1, 1, 100, 1, 1, 100, 1]],
    ])
    for n in (2, 5, 15, 60, 250, 1000):
        inputs.append(Call(List(random, n, 0, 999)))
    return inputs


# === SLUG: house-robber ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Calls, List, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[0]],
        [[400]],
        [[2, 1, 1, 2]],
        [[3, 5, 4]],
        [[0, 0, 0, 0]],
        [[2, 7, 9, 3, 1]],
    ])
    for n in (2, 6, 15, 35, 70, 100):
        inputs.append(Call(List(random, n, 0, 400)))
    return inputs


# === SLUG: coin-change ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Calls, Distinct, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[1], 0],
        [[2], 3],
        [[1, 3, 4], 6],
        [[2_147_483_647], 1],
        [[186, 419, 83, 408], 6249],
        [[2, 5, 10, 1], 27],
    ])
    for count, amount in ((3, 20), (5, 100), (8, 500), (10, 2000), (12, 10000), (4, 150)):
        coins = Distinct(random, count, 1, 300)
        inputs.append(Call(coins, amount))
    return inputs


# === SLUG: decode-ways ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        ["0"],
        ["6"],
        ["10"],
        ["27"],
        ["100"],
        ["2101"],
        ["1" * 40],
    ])
    for n in (4, 10, 20, 40, 80):
        buf: list[str] = []
        for i in range(n):
            # Build 4-character blocks [7..9][1..2][3..6][3..9] so total ways stay below 2^31 - 1.
            rem = i % 4
            if rem == 0:
                buf.append(chr(ord("7") + Between(random, 0, 2)))
            elif rem == 1:
                buf.append(chr(ord("1") + Between(random, 0, 1)))
            elif rem == 2:
                buf.append(chr(ord("3") + Between(random, 0, 3)))
            else:
                buf.append(chr(ord("3") + Between(random, 0, 6)))
        inputs.append(Call("".join(buf)))
    return inputs


# === SLUG: word-break ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        ["a", ["a"]],
        ["a", ["b"]],
        ["aaaaaaa", ["aaaa", "aaa"]],
        ["aaaaaaa", ["aaaa", "aa"]],
        ["a" * 150 + "b", ["a", "aa", "aaa", "aaaa", "aaaaa"]],
        ["cars", ["car", "ca", "rs"]],
    ])
    alpha = "abcd"
    for n, word_count, ok in ((8, 4, True), (20, 8, False), (60, 15, True), (150, 25, True), (300, 30, False)):
        seen: set[str] = set()
        word_dict: list[str] = []
        while len(word_dict) < word_count:
            w_len = Between(random, 2, 7)
            w = "".join(alpha[Between(random, 0, len(alpha) - 1)] for _ in range(w_len))
            if w not in seen:
                seen.add(w)
                word_dict.append(w)
        parts: list[str] = []
        total_len = 0
        while total_len < n:
            w = word_dict[Between(random, 0, len(word_dict) - 1)]
            if total_len + len(w) > n:
                break
            parts.append(w)
            total_len += len(w)
        s = "".join(parts)
        if not s:
            s = word_dict[0]
        if not ok:
            if len(s) == 300:
                s = s[:299] + "z"
            else:
                s += "z"
        inputs.append(Call(s, word_dict))
    return inputs


# === SLUG: jump-game-vii ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        ["00", 1, 1],
        ["01", 1, 1],
        ["011010", 2, 3],
        ["01101110", 2, 3],
        ["0" + "0" * 5000, 2, 2500],
        ["0" + "1" * 10 + "0", 5, 9],
    ])
    for n, lo, hi in ((10, 2, 4), (30, 3, 7), (200, 5, 15), (2000, 10, 40), (20000, 50, 500)):
        buf = ["0"] * n
        for i in range(1, n - 1):
            if Between(random, 0, 2) == 0:
                buf[i] = "1"
        inputs.append(Call("".join(buf), lo, hi))
    return inputs


# === SLUG: number-of-people-aware-of-a-secret ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [2, 1, 2],
        [4, 1, 3],
        [6, 2, 4],
        [10, 2, 5],
        [50, 1, 50],
        [1000, 1, 1000],
        [1000, 2, 10],
    ])
    for n in (8, 25, 100, 400, 999):
        delay = Between(random, 1, max(1, n // 3))
        forget = Between(random, delay + 1, min(n, delay + n // 2 + 1))
        inputs.append(Call(n, delay, forget))
    return inputs


# === SLUG: partition-equal-subset-sum ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Calls, List, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[1]],
        [[2, 2]],
        [[1, 2, 5]],
        [[3, 3, 3, 4, 5]],
        [[1, 5, 11, 5]],
        [[100, 100, 100, 100, 100, 100]],
    ])
    for n in (4, 10, 25, 60, 120, 200):
        inputs.append(Call(List(random, n, 1, 100)))
    return inputs


# === SLUG: target-sum ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, List, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[0], 0],
        [[0, 0, 0], 0],
        [[1], 1],
        [[1], 2],
        [[1, 1, 1, 1, 1], 3],
        [[1, 0], 1],
    ])
    for n in (3, 7, 12, 16, 20):
        nums = List(random, n, 0, 50)
        total = sum(nums)
        target = Between(random, -total, total)
        inputs.append(Call(nums, target))
    return inputs


# === SLUG: coin-change-ii ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Calls, Distinct, Mulberry32
    random = Mulberry32(seed)

    def max_ok(amount: int, coins: list[int]) -> bool:
        dp = [0] * (amount + 1)
        dp[0] = 1
        for c in coins:
            for s in range(c, amount + 1):
                dp[s] += dp[s - c]
                if dp[s] > 2_147_483_647:
                    return False
        return True

    inputs = Calls([
        [0, [7]],
        [3, [2]],
        [5, [1, 2, 5]],
        [10, [10]],
        [500, [3, 5, 7, 8, 9, 10, 11]],
        [5000, [5000, 2500, 1000]],
    ])
    for amount, k, lo in (
        (15, 3, 10),
        (40, 4, 25),
        (120, 5, 60),
        (400, 6, 150),
        (1000, 8, 400),
        (2500, 60, 1800),
    ):
        coins = Distinct(random, k, max(1, lo // 3), min(5000, lo * 2))
        while not max_ok(amount, coins):
            amount //= 2
        inputs.append(Call(amount, coins))
    return inputs


# === SLUG: last-stone-weight-ii ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Calls, List, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[5]],
        [[5, 5]],
        [[1, 2]],
        [[2, 7, 4, 1, 8, 1]],
        [[31, 26, 33, 21, 40]],
        [[100, 100, 100, 100, 99]],
    ])
    for n in (4, 8, 14, 22, 30):
        inputs.append(Call(List(random, n, 1, 100)))
    return inputs
