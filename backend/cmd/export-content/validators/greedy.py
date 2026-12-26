# === SLUG: assign-cookies ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 30_000, 1, 2_147_483_647)
    Ints(args[1], 0, 30_000, 1, 2_147_483_647)


# === SLUG: maximum-units-on-a-truck ===
def validate(raw_input: str) -> None:
    from constraints import Int, Pairs, parse_call_args
    args = parse_call_args(raw_input, 2)
    Pairs(args[0], 1, 1_000, 1, 1_000)
    Int(args[1], 1, 1_000_000)


# === SLUG: best-time-to-buy-and-sell-stock-ii ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 30_000, 0, 10_000)


# === SLUG: two-city-scheduling ===
def validate(raw_input: str) -> None:
    from constraints import Need, Pairs, parse_call_args
    args = parse_call_args(raw_input, 1)
    costs = Pairs(args[0], 2, 100, 1, 1_000)
    Need(len(costs) % 2 == 0)


# === SLUG: non-overlapping-intervals ===
def validate(raw_input: str) -> None:
    from constraints import Need, Pairs, parse_call_args
    args = parse_call_args(raw_input, 1)
    segs = Pairs(args[0], 1, 100_000, -50_000, 50_000)
    for a, b in segs:
        Need(a < b)


# === SLUG: jump-game ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 10_000, 0, 100_000)


# === SLUG: partition-labels ===
def validate(raw_input: str) -> None:
    from constraints import LOWER, Str, parse_call_args
    args = parse_call_args(raw_input, 1)
    Str(args[0], LOWER, 1, 500)


# === SLUG: gas-station ===
def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    gas = Ints(args[0], 1, 100_000, 0, 10_000)
    cost = Ints(args[1], 1, 100_000, 0, 10_000)
    Need(len(gas) == len(cost))
    n = len(gas)
    prefix = [0] * (n + 1)
    for i in range(n):
        prefix[i + 1] = prefix[i] + gas[i] - cost[i]
    total = prefix[n]
    if total < 0:
        return
    # Verify that only one start station completes the circuit.
    suf_min = [0] * (n + 1)
    suf_min[n] = prefix[n]
    for i in range(n - 1, -1, -1):
        suf_min[i] = min(suf_min[i + 1], prefix[i])
    pref_min = 0
    found = False
    for s in range(n):
        pref_min = min(pref_min, prefix[s])
        if suf_min[s + 1] < prefix[s] or pref_min + total < prefix[s]:
            continue
        Need(not found)
        found = True
    Need(found)
