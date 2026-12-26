# === SLUG: climbing-stairs ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args
    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 45)


# === SLUG: min-cost-climbing-stairs ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 2, 1_000, 0, 999)


# === SLUG: house-robber ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100, 0, 400)


# === SLUG: coin-change ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args
    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 12, 1, 2_147_483_647)
    Int(args[1], 0, 10_000)


# === SLUG: decode-ways ===
def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args
    args = parse_call_args(raw_input, 1)
    s = Str(args[0], r"[0-9]{1,100}")
    prev2, prev1 = 0, 1
    for i, ch in enumerate(s):
        cur = 0
        if ch != "0":
            cur += prev1
        if i > 0 and (s[i - 1] == "1" or (s[i - 1] == "2" and ch <= "6")):
            cur += prev2
        Need(cur <= 2_147_483_647)
        prev2, prev1 = prev1, cur


# === SLUG: word-break ===
def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args
    args = parse_call_args(raw_input, 2)
    Str(args[0], r"[a-z]{1,300}")
    raw_dict = args[1]
    Need(isinstance(raw_dict, (list, tuple)) and 1 <= len(raw_dict) <= 1_000)
    words = set()
    for item in raw_dict:
        w = Str(item, r"[a-z]{1,20}")
        Need(w not in words)
        words.add(w)


# === SLUG: jump-game-vii ===
def validate(raw_input: str) -> None:
    from constraints import Int, Need, Str, parse_call_args
    args = parse_call_args(raw_input, 3)
    s = Str(args[0], r"[01]+")
    Need(2 <= len(s) <= 100_000 and s[0] == "0")
    min_jump = Int(args[1], 1, len(s) - 1)
    Int(args[2], min_jump, len(s) - 1)


# === SLUG: number-of-people-aware-of-a-secret ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args
    args = parse_call_args(raw_input, 3)
    n = Int(args[0], 2, 1_000)
    delay = Int(args[1], 1, n - 1)
    Int(args[2], delay + 1, n)


# === SLUG: partition-equal-subset-sum ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 200, 1, 100)


# === SLUG: target-sum ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 20, 0, 1_000)
    Int(args[1], -1_000, 1_000)
    Need(sum(nums) <= 1_000)


# === SLUG: coin-change-ii ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    amount = Int(args[0], 0, 5_000)
    coins = Ints(args[1], 1, 300, 1, 5_000)
    Need(len(set(coins)) == len(coins))
    dp = [0] * (amount + 1)
    dp[0] = 1
    for c in coins:
        for s in range(c, amount + 1):
            dp[s] += dp[s - c]
            Need(dp[s] <= 2_147_483_647)


# === SLUG: last-stone-weight-ii ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 30, 1, 100)
