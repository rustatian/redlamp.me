class Solution:
    def canCompleteCircuit(self, gas: list[int], cost: list[int]) -> int:
        total = 0
        tank = 0
        start = 0
        for i in range(len(gas)):
            diff = gas[i] - cost[i]
            total += diff
            tank += diff
            if tank < 0:
                start = i + 1
                tank = 0
        return start if total >= 0 else -1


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
